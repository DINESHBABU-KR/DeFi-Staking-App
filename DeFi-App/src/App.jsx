import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { ToastContainer } from 'react-toastify';
import Nav from './pages/Nav.jsx'
import Home from './pages/Home.jsx'
import { wagmiConfig } from "./config/wagmi.js";

const queryClient = new QueryClient();

function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Nav />
        <Home />
        <ToastContainer />
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default App
