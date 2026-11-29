import ast
import secrets
from collections import Counter
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ProgrammingError

from app.nucleo.banco import Base, url_sqlalchemy
from app.nucleo.config import settings

BACKEND = Path(__file__).resolve().parents[1]
VERSOES = BACKEND / "migracoes" / "versions"


def _config() -> Config:
    return Config(str(BACKEND / "alembic.ini"))


def _revisao_do_arquivo(arquivo: Path) -> str:
    for no in ast.parse(arquivo.read_text(encoding="utf-8")).body:
        if isinstance(no, ast.AnnAssign | ast.Assign):
            alvos = [no.target] if isinstance(no, ast.AnnAssign) else no.targets
            if any(getattr(alvo, "id", None) == "revision" for alvo in alvos):
                return ast.literal_eval(no.value)
    raise AssertionError(f"{arquivo.name} não define revision")


def test_cada_migration_tem_uma_revisao_propria():
    arquivos = sorted(VERSOES.glob("*.py"))
    repetidas = {
        revisao: [a.name for a in arquivos if _revisao_do_arquivo(a) == revisao]
        for revisao, total in Counter(map(_revisao_do_arquivo, arquivos)).items()
        if total > 1
    }

    assert repetidas == {}


def test_as_migrations_formam_uma_cadeia_unica():
    scripts = ScriptDirectory.from_config(_config())

    assert len(scripts.get_heads()) == 1
    assert len(list(scripts.walk_revisions())) == len(list(VERSOES.glob("*.py")))


@pytest.fixture
def banco_vazio(monkeypatch: pytest.MonkeyPatch) -> Iterator[str]:
    servidor = make_url(url_sqlalchemy(settings.DATABASE_URL))
    nome = f"vero_migracoes_{secrets.token_hex(4)}"
    admin = create_engine(servidor, isolation_level="AUTOCOMMIT")
    try:
        with admin.connect() as conexao:
            conexao.execute(text(f'CREATE DATABASE "{nome}"'))
    except ProgrammingError:
        admin.dispose()
        pytest.skip("o usuário do banco de testes não pode criar bancos")

    url = servidor.set(database=nome).render_as_string(hide_password=False)
    monkeypatch.setattr(settings, "DATABASE_URL", url)
    yield url

    with admin.connect() as conexao:
        conexao.execute(text(f'DROP DATABASE IF EXISTS "{nome}" WITH (FORCE)'))
    admin.dispose()


def test_upgrade_head_cria_tudo_que_os_models_usam(banco_vazio: str):
    command.upgrade(_config(), "head")

    motor = create_engine(banco_vazio)
    try:
        inspetor = inspect(motor)
        tabelas = set(inspetor.get_table_names())
        faltando = {}
        for tabela in Base.metadata.sorted_tables:
            if tabela.name not in tabelas:
                faltando[tabela.name] = "tabela inteira"
                continue
            colunas = {c["name"] for c in inspetor.get_columns(tabela.name)}
            ausentes = sorted(c.name for c in tabela.columns if c.name not in colunas)
            if ausentes:
                faltando[tabela.name] = ausentes
    finally:
        motor.dispose()

    assert faltando == {}


def test_downgrade_da_ultima_migration_volta_e_sobe_de_novo(banco_vazio: str):
    configuracao = _config()
    command.upgrade(configuracao, "head")
    command.downgrade(configuracao, "-1")
    command.upgrade(configuracao, "head")

    scripts = ScriptDirectory.from_config(configuracao)
    motor = create_engine(banco_vazio)
    try:
        with motor.connect() as conexao:
            atual = conexao.execute(
                text("SELECT version_num FROM alembic_version")
            ).scalar()
    finally:
        motor.dispose()

    assert atual == scripts.get_current_head()
