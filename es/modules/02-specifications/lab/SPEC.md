# Especificación: `parse_duration`

## Propósito

Convertir una duración escrita de forma compacta por una persona, como `1h30m`, en un número entero de segundos. La usa un temporizador de línea de comandos (un programa que se ejecuta desde la terminal, `timer 1h30m`).

## Interfaz

```python
def parse_duration(text: str) -> int:
    """Return the duration described by `text`, in seconds."""
```

Coloca la función en un archivo llamado `duration.py`. (`text: str` significa que la entrada es texto, y `-> int` significa que la función devuelve un número entero.)

## Reglas

1. `text` consta de uno o más **componentes**. Cada componente es un entero no negativo (uno o más dígitos ASCII `0`–`9`) seguido inmediatamente de una letra de unidad.
2. Las unidades son `h` (horas, 3600 s), `m` (minutos, 60 s) y `s` (segundos, 1 s). Solo se aceptan letras minúsculas.
3. Los componentes deben aparecer en el orden `h`, luego `m`, luego `s`. Cada unidad aparece como máximo una vez. Se puede omitir cualquier unidad, pero debe haber al menos un componente.
4. No hay límite superior para el valor de un componente: `90m` es válido y significa 5400 segundos.
5. Se permiten ceros a la izquierda: `05m` son 300 segundos. `0s` es válido y devuelve 0.
6. No se permite ningún otro carácter en ninguna posición, incluidos espacios, signos (`+`, `-`), puntos decimales y nombres de unidad de más de una letra.
7. Si `text` no cumple las reglas 1 a 6, lanza `ValueError` (el error integrado de Python para «el tipo de valor es correcto, pero el valor no es aceptable») con un mensaje que incluya el `text` original.

## Ejemplos

| Entrada | Resultado |
|---|---|
| `"45s"` | `45` |
| `"1h30m"` | `5400` |
| `"2h5s"` | `7205` |
| `"90m"` | `5400` |
| `"30m1h"` | `ValueError` (orden) |
| `"1h 30m"` | `ValueError` (espacio) |
| `"1.5h"` | `ValueError` (decimal) |

## Objetivos excluidos

- Días, semanas o milisegundos.
- Lenguaje natural como `"an hour and a half"`.
- Unidades en mayúsculas.
