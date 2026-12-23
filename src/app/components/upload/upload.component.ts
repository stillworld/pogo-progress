import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild, ElementRef } from '@angular/core';

import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './upload.component.html',
  styleUrls: ['./upload.component.scss']
})
export class UploadComponent implements OnChanges {
  @Input() isProcessing = false;
  @Input() previewUrl: string | null = null;
  @Input() state: string = 'idle';
  @Input() errorMessage: string = '';
  @Input() displayTutorial: boolean = true;
  
  @ViewChild('exampleModal') exampleModal!: ElementRef<HTMLDialogElement>;
  
  @Output() fileDropped = new EventEmitter<File>();
  @Output() error = new EventEmitter<string>();
  @Output() playDemo = new EventEmitter<void>();

  isDragOver = false;
  isAnimatingOut = false;
  private animatingOutTimer: any = null;
  
  private readonly validTypes = ['image/jpeg', 'image/png', 'image/webp'];

  ngOnChanges(changes: SimpleChanges): void {
    const processingChange = changes['isProcessing'];
    if (processingChange) {
      if (processingChange.currentValue === true) {
        // Small delay so the image is visible for a beat before animating out
        clearTimeout(this.animatingOutTimer);
        this.animatingOutTimer = setTimeout(() => {
          this.isAnimatingOut = true;
        }, 150);
      } else {
        // Reset when processing ends (e.g. error state resets the form)
        clearTimeout(this.animatingOutTimer);
        this.isAnimatingOut = false;
      }
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleFile(file);
    }
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(): void {
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    if (this.isProcessing) {
      return;
    }
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleFile(file);
    } 
  }
  
  private handleFile(file: File): void {
    if (this.validTypes.includes(file.type)) {
      this.fileDropped.emit(file);
    } else {
      this.error.emit('Please upload a valid image file (JPG, PNG, WEBP).');
    }
  }

  openExampleModal(): void {
    if (this.exampleModal) {
      this.exampleModal.nativeElement.showModal();
      setTimeout(() => {
        this.exampleModal.nativeElement.classList.add('is-open');
      }, 10);
    }
  }

  closeExampleModal(): void {
    if (this.exampleModal) {
      this.exampleModal.nativeElement.classList.remove('is-open');
      setTimeout(() => {
        this.exampleModal.nativeElement.close();
      }, 300);
    }
  }

  onPlayDemo(): void {
    this.playDemo.emit();
  }
}
