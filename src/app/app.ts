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
  private polygonInProgress: Line | undefined;
  private nextPointLineIndicator = new Line({
    stroke: 'lightgrey',
  });
  private transformer: Konva.Transformer | undefined;
  private layer: Konva.Layer = new Konva.Layer();
  //todo move initializations to ctor?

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

    this.stage.add(this.layer);
    this.layer.add(this.transformer);
    this.layer.add(this.nextPointLineIndicator);

    this.stage.on('click', () => {
      const pointerPosition = this.stage.getPointerPosition();

      if (pointerPosition == null) {
        return;
      }

      this.transformer?.nodes([]);

      const existingPolygonClicked =
        this.layer.children.find(shape => (shape as Line).closed?.() && (shape as Line).intersects?.(pointerPosition));

      if (existingPolygonClicked != null) {
        this.transformer?.nodes([existingPolygonClicked]);
        return;
      }

      this.nextPointLineIndicator.points([]);

      if (this.polygonInProgress == null) {
        this.polygonInProgress = new Konva.Line({
          points: [pointerPosition.x, pointerPosition.y],
          stroke: 'black',
          draggable: false
        });

        this.layer.add(this.polygonInProgress);
      }
      else {
        if (this.isPointerPositionBackToStartOfLine(this.polygonInProgress)) {
          this.polygonInProgress.closed(true);
          this.polygonInProgress.draggable(true);
          this.transformer?.nodes([this.polygonInProgress]);

          this.polygonInProgress = undefined;
        }

        else {
          const prevPoints = this.polygonInProgress.points();

          this.polygonInProgress.points([...prevPoints, pointerPosition.x, pointerPosition.y]);
        }
      }
    });

    this.stage.on('mousemove', () => {
      const pointerPosition = this.stage.getPointerPosition();

      if (pointerPosition == null) {
        return;
      }

      const polygonInProgressLastPointX = this.polygonInProgress?.points()[this.polygonInProgress?.points().length - 2];
      const polygonInProgressLastPointY = this.polygonInProgress?.points()[this.polygonInProgress?.points().length - 1];

      if (this.polygonInProgress != null && polygonInProgressLastPointX != null && polygonInProgressLastPointY != null) {
        this.nextPointLineIndicator.points([
          polygonInProgressLastPointX,
          polygonInProgressLastPointY,
          pointerPosition.x,
          pointerPosition.y
        ]);
      }
    });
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
      this.polygonInProgress?.points([]);
      this.nextPointLineIndicator.points([]);
    }
  }
}
