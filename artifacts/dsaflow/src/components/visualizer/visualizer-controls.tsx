
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { SPEEDS } from './playback';

type VisualizerControlsProps = {
  isPlaying: boolean;
  canStep: boolean;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onReset: () => void;
  onPrev?: () => void;
  canPrev?: boolean;
  speed?: number;
  onSpeedChange?: (speed: number) => void;
  resetMode?: 'restore' | 'rewind';
};

export function VisualizerControls({
  isPlaying,
  canStep,
  onPlay,
  onPause,
  onNext,
  onReset,
  onPrev,
  canPrev = false,
  speed,
  onSpeedChange,
  resetMode = 'restore',
}: VisualizerControlsProps) {
  return (
    <div className="visualizer-controls" role="group" aria-label="Visualizer playback controls">
      {isPlaying ? (
        <button className="button-primary" onClick={onPause} data-testid="button-visualizer-pause">
          <Pause size={14} /> Pause
        </button>
      ) : (
        <button className="button-primary" onClick={onPlay} disabled={!canStep} data-testid="button-visualizer-play">
          <Play size={14} /> Play
        </button>
      )}

      {onPrev && (
        <button className="button-secondary" onClick={onPrev} disabled={!canPrev} data-testid="button-visualizer-prev">
          <SkipBack size={14} /> Previous
        </button>
      )}

      <button className="button-secondary" onClick={onNext} disabled={!canStep} data-testid="button-visualizer-next">
        <SkipForward size={14} /> Next Step
      </button>

      <button
        className="button-secondary"
        onClick={onReset}
        title={resetMode === 'rewind' ? 'Go back to the first step of this run' : 'Restore the starting data'}
        data-testid="button-visualizer-reset"
      >
        <RotateCcw size={14} /> {resetMode === 'rewind' ? 'Restart' : 'Reset'}
      </button>

      {speed !== undefined && onSpeedChange && (
        <label className="visualizer-speed">
          <span>Speed</span>
          <select
            value={speed}
            onChange={(event) => onSpeedChange(Number(event.target.value))}
            aria-label="Playback speed"
            data-testid="select-visualizer-speed"
          >
            {SPEEDS.map((option) => (
              <option value={option} key={option}>{option}×</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
