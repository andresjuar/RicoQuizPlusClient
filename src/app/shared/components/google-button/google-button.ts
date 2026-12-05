import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core';
import { GoogleButtonText, GoogleIdentityService } from '../../services/google-identity.service';

/** Espera tras el último cambio de tamaño antes de volver a dibujar el botón */
const RESIZE_DEBOUNCE_MS = 200;

/**
 * Botón oficial de "Continuar con Google". Emite el credential cuando el usuario
 * elige su cuenta; la página decide qué hacer con él (login o registro).
 */
@Component({
  selector: 'app-google-button',
  templateUrl: './google-button.html',
  styleUrl: './google-button.scss',
})
export class GoogleButton {
  private readonly google = inject(GoogleIdentityService);
  private readonly destroyRef = inject(DestroyRef);

  readonly text = input<GoogleButtonText>('continue_with');
  readonly credential = output<string>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  protected readonly enabled = this.google.enabled;
  protected readonly failed = signal(false);

  constructor() {
    // El botón se dibuja dentro de un div ya renderizado (Google necesita medir su ancho)
    afterNextRender(() => {
      if (!this.enabled) return;
      const el = this.host().nativeElement;
      this.render(el);

      // Google fija el ancho del botón en px al dibujarlo. Si la ventana cambia de tamaño
      // (girar el celular, achicar la ventana) se vuelve a dibujar con el ancho nuevo;
      // si no, el botón conserva el ancho anterior y provoca scroll horizontal.
      let lastWidth = el.clientWidth;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const observer = new ResizeObserver(() => {
        const width = el.clientWidth;
        if (Math.abs(width - lastWidth) < 8) return;
        lastWidth = width;
        clearTimeout(timer);
        timer = setTimeout(() => this.render(el), RESIZE_DEBOUNCE_MS);
      });
      observer.observe(el);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        clearTimeout(timer);
      });
    });
  }

  private render(el: HTMLElement): void {
    this.google
      .renderButton(el, this.text(), credential => this.credential.emit(credential))
      .catch(() => this.failed.set(true));
  }
}
