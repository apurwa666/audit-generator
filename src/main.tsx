import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/audit-ui.css';
import { installNumericInputGuard } from './utils/numericInputGuard';
import { DialogProvider } from './components/ui/DialogProvider';

installNumericInputGuard();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DialogProvider>
      <App />
    </DialogProvider>
  </StrictMode>,
);
