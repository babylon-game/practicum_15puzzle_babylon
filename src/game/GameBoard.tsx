import {
  type ChangeEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useSelector } from 'react-redux';
import { Dialog } from '@headlessui/react';
import classnames from 'classnames';

import Game from './Game';
import Button from '../components/Button';
import Select from '../components/Select';

import makeDataSelector from '../store/makeDataSelector';
import Range from '../components/Range';
import ToggleButton from '../components/ToggleButton';

const colors = [
  { from: '#86efac', to: '#22c55e', name: 'green' },
  { from: '#a5b4fc', to: '#6366f1', name: 'indigo' },
  { from: '#67e8f9', to: '#06b6d4', name: 'cyan' },
  { from: '#fda4af', to: '#f43f5e', name: 'rose' },
];

const game = new Game();

const statsSelector = makeDataSelector('gameStats');

function formattedTime(time: number) {
  const minutes = Math.floor(time / 60);
  const seconds = time % 60;
  return `${(minutes < 10) ? `0${minutes}` : minutes}:${(seconds < 10) ? `0${seconds}` : seconds}`;
}

export default function GameBoard({ onScore }: { onScore?: (score: number) => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [boardSize, setBoardSize] = useState(4);
  const [gameScore, setGameScore] = useState(0);
  const [tileFillColors, setTileFillColors] = useState(['#86efac', '#22c55e']);
  const [fillImage, setFillImage] = useState<HTMLImageElement | undefined>();
  const [isImageMode, setIsImageMode] = useState(false);
  const [isHintVisible, setIsHintVisible] = useState(false);
  const [sound, setSound] = useState<boolean>(false);
  const [volume, setVolume] = useState<string>('0.1');
  const [gameState, setGameState] = useState(game.state);
  const { moves, time } = useSelector(statsSelector);

  const gameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const toggleSound = (enabled: boolean) => {
    if (enabled && volume === '0') {
      setVolume('0.5');
    }

    if (!enabled) {
      setVolume('0');
    }

    setSound(enabled);
    localStorage.setItem('sound', sound ? 'on' : 'off');
  };

  const setVolumeVal = (volumeValue: string) => {
    if (volumeValue === '0') {
      setSound(false);
    }
    if (volumeValue !== '0' && !sound) {
      setSound(true);
    }
    localStorage.setItem('volume', volumeValue);
    setVolume(volumeValue);
  };

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setSettingsOpen(false);
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    const userSound = localStorage.getItem('sound');
    const userVolume = localStorage.getItem('volume');

    setSound(userSound === 'on');
    setVolume(userVolume ?? '0');
  }, []);

  useEffect(() => {
    localStorage.setItem('sound', sound ? 'on' : 'off');
    localStorage.setItem('volume', volume);
  }, [sound, volume]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gameContainer = gameRef.current;
    if (!canvas) throw new Error('Error');

    game.init(canvas, {
      boardSize,
      fieldFillColors: '#374251',
      tileFillColors,
      image: fillImage,
      volume: Number(localStorage.getItem('volume')),
      onPuzzleSolved: (score) => {
        onScore?.(score);
        setGameState('stopped');
        setGameScore(score);
      },
    });

    let fullscreenHandler: (event: KeyboardEvent) => void;

    if (gameContainer && document.fullscreenEnabled) {
      fullscreenHandler = (event: KeyboardEvent) => {
        if (event.code === 'KeyF') {
          if (document.fullscreenElement) {
            document.exitFullscreen();
          } else {
            gameContainer.requestFullscreen();
          }
        }
      };
      document.addEventListener('keydown', fullscreenHandler);
    }

    return () => {
      game.stop();
      document.removeEventListener('keydown', fullscreenHandler);
    };
  }, [boardSize, tileFillColors, fillImage, onScore]);

  const handleImageLoad = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          setFillImage(img);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
      game.stop();
      setGameState(game.state);
      setIsHintVisible(false);
    }
  };

  const handleGameModeChange = (value: boolean): void => {
    setIsImageMode(value);
    setFillImage(undefined);
    setIsHintVisible(false);
    game.stop();
    setGameState(game.state);
  };

  const renderHint = (className: string) => (
    <Button
      type="button"
      disabled={!fillImage}
      className={classnames('w-full btn-red-outline', className)}
      aria-pressed={isHintVisible}
      onClick={() => setIsHintVisible((visible) => !visible)}
    >
      Hint
    </Button>
  );

  const renderSettings = (layout: 'desktop' | 'mobile') => (
    <>
      <div className="my-6">
        <h6 className="text-sm font-bold">Board size:</h6>
        <Select
          value={boardSize}
          onChange={(value) => {
            game.stop();
            setGameState(game.state);
            setGameScore(0);
            setBoardSize(Number(value));
          }}
          options={[
            { value: 3, label: '3x3' },
            { value: 4, label: '4x4' },
            { value: 5, label: '5x5' },
            { value: 6, label: '6x6' },
          ]}
        />
      </div>
      <div className="relative my-6 align-center">
        <h6 className="text-sm font-bold mb-1">Game sound:</h6>
        <ToggleButton
          id={`${layout}-sound`}
          labelLeft="🔇"
          labelRight="🔈"
          checked={sound}
          className="text-base"
          onToggle={toggleSound}
        />
        <Range
          label="Volume:"
          value={volume}
          rangeSlide={setVolumeVal}
          className="text-base mt-1"
        />
      </div>
      <div className="my-6">
        <h6 className="text-sm font-bold mb-1">Game mode:</h6>
        <ToggleButton
          id={`${layout}-fillType`}
          checked={isImageMode}
          labelLeft="Numbers"
          labelRight="Image"
          className="text-base"
          onToggle={handleGameModeChange}
        />
        {isImageMode ? (
          <div className="my-3 grid gap-3 items-center">
            <label className="flex flex-col justify-between relative" htmlFor={`${layout}-imageInput`}>
              <Button
                as="div"
                className="w-full cursor-pointer h-12 btn-orange-filled dark:btn-green-filled"
              >
                Select image
              </Button>
              <input
                type="file"
                id={`${layout}-imageInput`}
                onChange={handleImageLoad}
                className={classnames(
                  'visually-hidden',
                )}
              />
            </label>
            {layout === 'desktop' && renderHint('h-12')}
          </div>
        ) : (
          <div className="my-3 grid grid-cols-2 grid-rows-2 gap-3">
            {colors.map(({ from, to, name }) => (
              <Button
                key={name}
                onClick={() => {
                  setTileFillColors([from, to]);
                  setFillImage(undefined);
                }}
                className={classnames(
                  'w-full h-12 bg-gradient-to-br rounded',
                  {
                    'from-green-300 to-green-500': name === 'green',
                    'from-indigo-300 to-indigo-500': name === 'indigo',
                    'from-cyan-300 to-cyan-500': name === 'cyan',
                    'from-rose-300 to-rose-500': name === 'rose',
                  },
                )}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div
      ref={gameRef}
      className={classnames(
        'mx-auto grid w-full max-w-[870px] gap-4 rounded-2xl p-3 sm:p-6',
        'lg:grid-cols-[minmax(0,3fr)_minmax(12rem,1fr)] lg:gap-5',
        'bg-orange-300 dark:bg-[#374251] items-start fullscreen:overflow-auto',
      )}
    >
      <div className="relative mx-auto w-full max-w-[600px]">
        <canvas
          ref={canvasRef}
          width={600}
          height={600}
          className="block h-auto w-full touch-manipulation"
        />
        {fillImage && (
          <img
            src={fillImage.src}
            alt=""
            className={classnames(
              'pointer-events-none absolute inset-0 h-full w-full object-cover',
              {
                hidden: !isHintVisible && gameState !== 'solved',
              },
            )}
          />
        )}
      </div>
      <div className="mx-auto w-full max-w-[600px] text-xl text-gray-700 dark:text-white lg:text-2xl">
        {isImageMode && renderHint('mb-2 min-h-[44px] lg:hidden')}
        <p className="my-3">
          Moves:&nbsp;
          {moves}
        </p>
        <p className="my-3">
          Time:&nbsp;
          {formattedTime(time)}
        </p>
        {gameScore > 0 ? (
          <p className="my-3">
            Score:&nbsp;
            {gameScore}
          </p>
        ) : (
          <p className="my-3">
            Score:&nbsp;&mdash;&nbsp;&brvbar;&brvbar;&nbsp;&mdash;
          </p>
        )}
        <Button
          className="min-h-[44px] w-full btn-orange-filled dark:btn-green-filled"
          onClick={() => {
            if (gameState === 'stopped') {
              game.start();
            } else {
              game.stop();
              setGameScore(0);
            }
            setGameState(game.state);
          }}
        >
          {game.state === 'stopped' ? 'Start' : 'Stop'}
        </Button>

        <Button
          type="button"
          className="mt-3 min-h-[44px] w-full btn-orange-outline dark:btn-green-outline lg:hidden"
          aria-haspopup="dialog"
          onClick={() => setSettingsOpen(true)}
        >
          Settings
        </Button>
        <div className="hidden lg:block">{renderSettings('desktop')}</div>
        <Dialog open={settingsOpen} onClose={setSettingsOpen} className="relative z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/50" aria-hidden="true" />
          <div className="fixed inset-0 flex items-end justify-center">
            <Dialog.Panel className={classnames(
              'max-h-[85vh] max-h-[85dvh] w-full max-w-xl overflow-y-auto overscroll-contain',
              'rounded-t-2xl bg-orange-50 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]',
              'text-gray-700 shadow-xl dark:bg-gray-800 dark:text-white',
            )}
            >
              <div className="flex items-center justify-between gap-4">
                <Dialog.Title as="h2">Settings</Dialog.Title>
                <Button
                  type="button"
                  className="min-h-[44px] btn-orange-outline dark:btn-green-outline"
                  onClick={() => setSettingsOpen(false)}
                >
                  Done
                </Button>
              </div>
              {renderSettings('mobile')}
            </Dialog.Panel>
          </div>
        </Dialog>
      </div>
    </div>
  );
}
