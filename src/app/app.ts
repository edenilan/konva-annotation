import {AfterContentInit, Component} from '@angular/core';
import {Stage} from 'konva/lib/Stage';
import {Line} from 'konva/lib/shapes/Line';
import {Vector2d} from 'konva/lib/types';
import Konva from 'konva'

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '(keyup.Escape)': 'cancelInProgressPolygon()',
    '(keyup.Backspace)': 'deleteSelectedPolygon()',
  }
})
export class App implements AfterContentInit {
  private stage!: Stage;
  private polygonInProgress: Line | undefined;
  private nextPointLineIndicator: Line;
  private transformer: Konva.Transformer;
  private readonly layer: Konva.Layer;

  constructor() {
    this.nextPointLineIndicator = new Line({
      stroke: 'lightgrey',
    });

    this.transformer = new Konva.Transformer({
      rotateAnchorOffset: 30,
      enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right']
    });

    this.layer = new Konva.Layer();
    Konva.Image.fromURL('/crowded-park.jpg', (image) => {
      this.layer.add(image);
      this.layer.add(this.transformer);
      this.layer.add(this.nextPointLineIndicator);
    });

  }
  ngAfterContentInit(): void {
    this.stage = new Konva.Stage({
      container: 'canvas-container',
      width: window.innerWidth,
      height: window.innerHeight,
    });

    this.stage.add(this.layer);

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
          stroke: 'red',
          draggable: false
        });

        this.layer.add(this.polygonInProgress);
      }
      else {
        if (this.isPointerPositionBackToStartOfLine(this.polygonInProgress)) {
          this.finalizePolygonInProgress();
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

  private finalizePolygonInProgress() {
    if (this.polygonInProgress == null) {
      return;
    }

    this.polygonInProgress.closed(true);
    this.polygonInProgress.draggable(true);
    this.transformer?.nodes([this.polygonInProgress]);

    this.polygonInProgress = undefined;
  }

  cancelInProgressPolygon() {
    this.polygonInProgress?.points([]);
    this.nextPointLineIndicator.points([]);
  }

  deleteSelectedPolygon() {
    const selectedPolygon = this.transformer.nodes()[0];

    if (selectedPolygon == null) {
      return;
    }

    selectedPolygon.destroy();
    this.transformer.nodes([]);
  }
}
