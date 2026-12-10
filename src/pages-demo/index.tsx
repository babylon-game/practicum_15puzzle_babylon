import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import GameBoard from '../game/GameBoard';
import { store } from '../store';
import '../styles.css';

const root = document.getElementById('app');

if (root) {
  createRoot(root).render(
    <Provider store={store}>
      <main className="min-h-screen bg-orange-50 p-3 sm:p-4">
        <h1 className="mb-2 text-center text-3xl">15 Puzzle</h1>
        <p className="mx-auto mb-4 max-w-lg text-center sm:mb-6">
          Press Start, then tap or click a tile next to the empty space or use the arrow keys.
        </p>
        <GameBoard />
      </main>
    </Provider>,
  );
}
