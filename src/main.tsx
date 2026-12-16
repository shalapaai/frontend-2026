import { createRoot } from 'react-dom/client';
import './index.css';
import { store } from './store/index.js';
import { Provider } from 'react-redux';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage/LoginPage';
import { RegisterPage } from './pages/RegisterPage/RegisterPage';
import { PresentationsPage } from './pages/PresentationsPage/PresentationsPage';
import { EditorPage } from './pages/EditorPage/EditorPage';
import { ProtectedRoute } from './components/ProtectedRoute/ProtectedRoute';
import { Toast } from './components/ui/Toast/Toast';

const root = createRoot(document.getElementById('root')!);

root.render(
    <Provider store={store}>
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/" element={<ProtectedRoute><PresentationsPage /></ProtectedRoute>} />
                <Route path="/editor/:id?" element={<ProtectedRoute><EditorPage /></ProtectedRoute>} />
                <Route path="/view/:id" element={<ProtectedRoute><EditorPage preview /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Toast />
        </BrowserRouter>
    </Provider>
);