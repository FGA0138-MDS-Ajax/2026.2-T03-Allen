import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';

interface RouterContextType {
  rota: string;
  navegar: (caminho: string) => void;
}

const RouterContext = createContext<RouterContextType>({
  rota: '/',
  navegar: () => {},
});

const ROTAS_PUBLICAS_SESSAO = new Set([
  '/entrar',
  '/login',
  '/cadastro',
  '/boas-vindas',
  '/bem-vindo',
  '/privacidade',
]);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [rota, setRota] = useState<string>(
    () => window.location.pathname || '/'
  );

  useEffect(() => {
    const handlePopState = () => {
      setRota(window.location.pathname || '/');
    };
    const handleSessaoExpirada = () => {
      const atual = window.location.pathname || '/';
      if (!ROTAS_PUBLICAS_SESSAO.has(atual)) {
        window.history.pushState({}, '', '/entrar');
        setRota('/entrar');
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('vero:sessao-expirada', handleSessaoExpirada);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('vero:sessao-expirada', handleSessaoExpirada);
    };
  }, []);

  const navegar = (caminho: string) => {
    if (window.location.pathname !== caminho) {
      window.history.pushState({}, '', caminho);
      setRota(caminho);
      window.scrollTo(0, 0);
    }
  };

  return (
    <RouterContext.Provider value={{ rota, navegar }}>
      {children}
    </RouterContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useNavegacao = () => useContext(RouterContext);
