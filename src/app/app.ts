import {AfterContentInit, Component, signal} from '@angular/core';
import {Layer} from 'konva/lib/Layer';
import {Stage} from 'konva/lib/Stage';
import {Line} from 'konva/lib/shapes/Line';
import {Vector2d} from 'konva/lib/types';
import Konva from 'konva'

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: { //todo  better to avoid document (use tabIndex instead)
    '(document:keyup)': 'onKeyUp($event)',
  }
})
export class App implements AfterContentInit {
  protected readonly title = signal('konva-play');
  private stage!: Stage;
  private lineInProgress: Line | undefined; //todo use this
  private commitedPointsInProgress: number[] = [];
  private transformer: Konva.Transformer | undefined;

  ngAfterContentInit(): void {
    this.stage = new Konva.Stage({
      container: 'canvas-container',
      width: window.innerWidth,
      height: window.innerHeight,
    });

    this.transformer = new Konva.Transformer({
      rotateAnchorOffset: 30,
      enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right']

    });

    const layer = new Konva.Layer();

    layer.add(this.transformer);
    this.stage.add(layer);

    this.stage.on('click', () => {
      const pointerPosition = this.stage.getPointerPosition();

      if (pointerPosition == null) {
        return;
      }

      this.transformer?.nodes([]);

      const existingShapeClicked =
        layer.children.find(shape => (shape as Line).closed?.() && (shape as Line).intersects?.(pointerPosition));

      if (existingShapeClicked != null) {
        this.transformer?.nodes([existingShapeClicked]);
        return;
      }

      if (this.lineInProgress == null) {
        this.lineInProgress = new Konva.Line({
          points: [pointerPosition.x, pointerPosition.y],
          stroke: 'black',
          draggable: true
        });

        layer.add(this.lineInProgress);
      }
      else {
        if (this.isPointerPositionBackToStartOfLine(this.lineInProgress)) {
          this.lineInProgress.closed(true);
          this.transformer?.nodes([this.lineInProgress]);

          this.lineInProgress = undefined;
        }

        else {
          this.lineInProgress.points([...this.commitedPointsInProgress, pointerPosition.x, pointerPosition.y]);
        }
      }

      this.commitedPointsInProgress = this.lineInProgress?.points() ?? [];
    });

    this.stage.on('mousemove', () => {
      const pointerPosition = this.stage.getPointerPosition();

      if (pointerPosition == null || this.lineInProgress == null) {
        return;
      }

      const pointsInProgress = this.lineInProgress.points?.() ?? [];

      if (pointsInProgress.length > 0) {
        this.lineInProgress.points([...this.commitedPointsInProgress, pointerPosition.x, pointerPosition.y]);
      }
    })
  }

  private isPointerPositionBackToStartOfLine(line: Line): boolean {
    const pointerPosition = this.stage.getPointerPosition();
    const firstPointX = line?.points?.()?.[0];
    const firstPointY = line?.points?.()?.[1];

    if (pointerPosition == null || firstPointX == null || firstPointY == null) {
      return false;
    }

    const firstPointVector = {x : firstPointX, y : firstPointY};
    const isPointerCloseToStartOfLine = this.arePointsAdjacent(pointerPosition, firstPointVector);

    return isPointerCloseToStartOfLine;
  }

  private arePointsAdjacent(point1: Vector2d, point2: Vector2d, distanceThreshold: number = 15): boolean {
    const distance = Math.sqrt(Math.pow(point2.x - point1.x, 2) + Math.pow(point2.y - point1.y, 2));

    return distance < distanceThreshold;
  }

  onKeyUp($event: KeyboardEvent) {
    if ($event.key === 'Escape') {
      this.lineInProgress?.points([])
    }
  }
}
