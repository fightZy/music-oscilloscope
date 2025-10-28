import { createBrowserRouter } from 'react-router-dom'
import App from './App'
import Studio from '@pages/Studio'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <Studio />,
      },
    ],
  },
])

