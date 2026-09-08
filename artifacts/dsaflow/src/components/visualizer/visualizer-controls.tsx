import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';

type VisualizerControlsProps = {
  isPlaying: boolean;
  canStep: boolean;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onReset: () => void;
};

export function VisualizerControls({ isPlaying, canStep, onPlay, onPause, onNext, onReset }: VisualizerControlsProps) {
  return (
    <div className="visualizer-controls" role="group" aria-label="Visualizer playback controls">
      {isPlaying ? (
        <button className="button-primary" onClick={onPause} data-testid="button-visualizer-pause"><Pause size={14} /> Pause</button>
      ) : (
        <button className="button-primary" onClick={onPlay} disabled={!canStep} data-testid="button-visualizer-play"><Play size={14} /> Play</button>
      )}
      <button className="button-secondary" onClick={onNext} disabled={!canStep} data-testid="button-visualizer-next"><SkipForward size={14} /> Next Step</button>
      <button className="button-secondary" onClick={onReset} data-testid="button-visualizer-reset"><RotateCcw size={14} /> Reset</button>
    </div>
  );
}