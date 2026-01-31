import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { SideQuestProvider } from './context/SideQuestContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SideQuestProvider>
      <App />
    </SideQuestProvider>
  </React.StrictMode>
);
