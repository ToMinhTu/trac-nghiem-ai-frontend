import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { App } from './App.jsx';
import { applyTheme, loadTheme } from './lib/theme.js';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';

// Áp dụng trước khi vẽ để trang không nháy màu mặc định.
applyTheme(loadTheme());

// Dùng dạng router này để hỏi lại được khi rời trang chưa lưu. Đường dẫn vẫn khai báo trong App.
const router = createBrowserRouter([{ path: '*', element: <App /> }]);
createRoot(document.getElementById('root')).render(<RouterProvider router={router} />);
