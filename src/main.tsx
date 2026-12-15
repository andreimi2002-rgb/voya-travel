import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonturi găzduite local (licență SIL OFL 1.1), fără servicii externe; includ subsetul latin-ext pentru ă, â, î, ș, ț.
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import '@fontsource-variable/inter';
import './styles/index.css';
import App from './App.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('Elementul #root lipsește din index.html.');

createRoot(root).render(<StrictMode><App /></StrictMode>);
