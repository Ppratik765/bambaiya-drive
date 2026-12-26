// Links WebGL programs with ANGLE over Direct3D 11, as browsers do on Windows, and prints how long each took:
//   compile.exe DIR NAME...   reads DIR/NAME.v and DIR/NAME.f
#include <stdio.h>
#include <stdlib.h>
#include <windows.h>
#define API __stdcall
typedef void *Ptr;
typedef int Int;
typedef unsigned Uint;
#define FROM(lib, ret, name, args)      \
  typedef ret(API *T_##name) args;      \
  T_##name name = (T_##name)GetProcAddress(lib, #name);

static char *text(const char *dir, const char *name, const char *end) {
  char path[600];
  snprintf(path, sizeof path, "%s/%s.%s", dir, name, end);
  FILE *f = fopen(path, "rb");
  if (!f) return 0;
  fseek(f, 0, SEEK_END);
  long n = ftell(f);
  rewind(f);
  char *s = malloc(n + 1);
  n = fread(s, 1, n, f);
  s[n] = 0;
  fclose(f);
  return s;
}

int main(int argc, char **argv) {
  setvbuf(stdout, 0, _IONBF, 0);
  HMODULE gl = LoadLibraryA("libGLESv2.dll"), egl = LoadLibraryA("libEGL.dll");
  if (!gl || !egl) return printf("cannot load ANGLE: %lu\n", GetLastError()), 1;
  FROM(egl, Ptr, eglGetProcAddress, (const char *))
  FROM(egl, Int, eglInitialize, (Ptr, Int *, Int *))
  FROM(egl, Int, eglChooseConfig, (Ptr, const Int *, Ptr *, Int, Int *))
  FROM(egl, Ptr, eglCreateContext, (Ptr, Ptr, Ptr, const Int *))
  FROM(egl, Ptr, eglCreatePbufferSurface, (Ptr, Ptr, const Int *))
  FROM(egl, Int, eglMakeCurrent, (Ptr, Ptr, Ptr, Ptr))
  FROM(egl, Int, eglGetError, (void))
  typedef Ptr(API * GetDisplay)(Uint, Ptr, const Int *);
  GetDisplay display = (GetDisplay)eglGetProcAddress("eglGetPlatformDisplayEXT");
  // EGL_PLATFORM_ANGLE_TYPE_ANGLE = Direct3D 11
  Int which[] = {0x3203, 0x3208, 0x3038}, major, minor, count;
  Ptr d = display(0x3202, 0, which), config;
  if (!eglInitialize(d, &major, &minor)) return printf("no Direct3D 11: %x\n", eglGetError()), 1;
  Int want[] = {0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8, 0x3038}, es3[] = {0x3098, 3, 0x3038},
      size[] = {0x3057, 16, 0x3056, 16, 0x3038};
  eglChooseConfig(d, want, &config, 1, &count);
  Ptr context = eglCreateContext(d, config, 0, es3), surface = eglCreatePbufferSurface(d, config, size);
  if (!eglMakeCurrent(d, surface, surface, context)) return printf("no context: %x\n", eglGetError()), 1;
  FROM(gl, Uint, glCreateShader, (Uint))
  FROM(gl, void, glShaderSource, (Uint, Int, const char **, Ptr))
  FROM(gl, void, glCompileShader, (Uint))
  FROM(gl, Uint, glCreateProgram, (void))
  FROM(gl, void, glAttachShader, (Uint, Uint))
  FROM(gl, void, glLinkProgram, (Uint))
  FROM(gl, void, glGetProgramiv, (Uint, Uint, Int *))
  FROM(gl, void, glGetShaderiv, (Uint, Uint, Int *))
  FROM(gl, void, glGetProgramInfoLog, (Uint, Int, Int *, char *))
  FROM(gl, void, glGetShaderInfoLog, (Uint, Int, Int *, char *))
  for (int i = 2; i < argc; i++) {
    char log[600] = "";
    Int ok = 1;
    Uint program = glCreateProgram();
    for (int k = 0; k < 2 && ok; k++) {
      const char *source = text(argv[1], argv[i], k ? "f" : "v");
      if (!source) return printf("no such program: %s\n", argv[i]), 1;
      Uint shader = glCreateShader(k ? 0x8B30 : 0x8B31);
      glShaderSource(shader, 1, &source, 0);
      glCompileShader(shader);
      glGetShaderiv(shader, 0x8B81, &ok);
      if (!ok) glGetShaderInfoLog(shader, 500, 0, log);
      glAttachShader(program, shader);
    }
    DWORD start = GetTickCount();
    if (ok) {
      glLinkProgram(program); // Microsoft's compiler does its work here
      glGetProgramiv(program, 0x8B82, &ok);
      if (!ok) glGetProgramInfoLog(program, 500, 0, log);
    }
    for (char *c = log; *c; c++)
      if (*c == '\n' || *c == '\r') *c = ' ';
    printf("%lu %s %s %s\n", GetTickCount() - start, argv[i], ok ? "ok" : "FAILED", log);
  }
  return 0;
}
