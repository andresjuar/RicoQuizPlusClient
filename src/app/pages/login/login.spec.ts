import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { GoogleButton } from '../../shared/components/google-button/google-button';
import { ApiError } from '../../shared/models/api.model';
import { User } from '../../shared/models/user.model';
import { AuthService } from '../../shared/services/auth.service';
import { ToastService } from '../../shared/services/toast.service';
import { Login } from './login';

/** Sustituye al botón real para no cargar el script de Google Identity Services */
@Component({ selector: 'app-google-button', template: '' })
class GoogleButtonStub {
  readonly text = input<string>();
  readonly credential = output<string>();
}

describe('Login (formulario)', () => {
  let fixture: ComponentFixture<Login>;
  let el: HTMLElement;
  /** Respuesta simulada de POST /auth/login: la prueba decide cuándo y cómo termina */
  let login$: Subject<User>;

  const auth = { login: vi.fn(), loginWithGoogle: vi.fn() };
  const toast = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };

  const input = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  const submitButton = () => el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const fieldError = (id: string) =>
    input(id).closest('.field')!.querySelector('.field__error')?.textContent?.trim() ?? null;

  /** Escribe en un campo y lo marca como tocado (input + blur), como lo haría el usuario */
  const type = (id: string, value: string) => {
    const field = input(id);
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    login$ = new Subject<User>();
    auth.login.mockReset().mockReturnValue(login$);
    toast.success.mockReset();

    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: auth },
        { provide: ToastService, useValue: toast },
      ],
    });
    TestBed.overrideComponent(Login, {
      remove: { imports: [GoogleButton] },
      add: { imports: [GoogleButtonStub] },
    });

    fixture = TestBed.createComponent(Login);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  describe('errores por campo', () => {
    it('no muestra errores antes de que el usuario toque los campos', () => {
      expect(fieldError('email')).toBeNull();
      expect(fieldError('password')).toBeNull();
    });

    it('muestra que el correo y la contraseña son obligatorios al dejarlos vacíos', () => {
      type('email', '');
      type('password', '');

      expect(fieldError('email')).toBe('El correo es obligatorio.');
      expect(fieldError('password')).toBe('La contraseña es obligatoria.');
    });

    it('muestra el error de formato de correo y de longitud mínima de la contraseña', () => {
      type('email', 'no-es-un-correo');
      type('password', 'corta');

      expect(fieldError('email')).toBe('Ingresa un correo válido.');
      expect(fieldError('password')).toBe('Debe tener al menos 8 caracteres.');
    });

    it('quita los errores cuando los datos son válidos', () => {
      type('email', 'no-es-un-correo');
      type('email', 'ana@correo.com');
      type('password', '12345678');

      expect(fieldError('email')).toBeNull();
      expect(fieldError('password')).toBeNull();
    });
  });

  describe('botón de envío', () => {
    it('está deshabilitado mientras el formulario es inválido', () => {
      expect(submitButton().disabled).toBe(true);

      type('email', 'ana@correo.com');
      expect(submitButton().disabled).toBe(true);

      type('password', '12345678');
      expect(submitButton().disabled).toBe(false);
    });

    it('se deshabilita y dice "Entrando…" mientras se procesa el login', () => {
      type('email', 'ana@correo.com');
      type('password', '12345678');

      submitButton().click();
      fixture.detectChanges();

      expect(auth.login).toHaveBeenCalledWith('ana@correo.com', '12345678');
      expect(submitButton().disabled).toBe(true);
      expect(submitButton().textContent?.trim()).toBe('Entrando…');

      // Un segundo clic mientras está procesando no manda otra petición
      submitButton().click();
      expect(auth.login).toHaveBeenCalledTimes(1);
    });

    it('al fallar, muestra el mensaje de la API y vuelve a habilitar el botón', () => {
      type('email', 'ana@correo.com');
      type('password', '12345678');
      submitButton().click();
      fixture.detectChanges();

      login$.error(new ApiError('Credenciales inválidas', 401));
      fixture.detectChanges();

      expect(el.querySelector('[role="alert"]')?.textContent?.trim()).toBe('Credenciales inválidas');
      expect(submitButton().disabled).toBe(false);
      expect(submitButton().textContent?.trim()).toBe('Iniciar sesión');
    });

    it('al iniciar sesión, saluda y navega al dashboard', () => {
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      type('email', 'ana@correo.com');
      type('password', '12345678');
      submitButton().click();

      login$.next({ displayName: 'Ana' } as User);

      expect(toast.success).toHaveBeenCalledWith('¡Hola de nuevo, Ana!');
      expect(navigate).toHaveBeenCalledWith('/dashboard');
    });
  });
});
