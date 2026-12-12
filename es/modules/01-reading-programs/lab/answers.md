# Respuestas de los ejercicios de seguimiento

Consúltalas solo después de haber predicho *y* ejecutado cada ejercicio. Para cada ejercicio que hayas fallado, escribe una frase sobre la regla que no habías entendido.

| Ejercicio | Salida | Concepto |
|---|---|---|
| 1 | `10 7` | La asignación copia la *referencia* al valor. Volver a asociar `x` con un número nuevo no afecta a `y`. Los enteros no se pueden modificar en el lugar. |
| 2 | `3.5 3 1 -4` | `/` siempre da un float. `//` es la división *entera con redondeo hacia abajo*: redondea hacia el infinito negativo, así que `-7 // 2` es `-4`, no `-3`. `%` es el resto. |
| 3 | `10 4` | `range(1, 5)` es 1, 2, 3, 4 (el final queda excluido). La variable del bucle sigue existiendo después del bucle y conserva su último valor. |
| 4 | `[1, 2, 3, 4] [1, 2, 3, 4] [1, 2, 3, 4, 5]` | `b = a` crea dos nombres para la **misma** lista (alias). `a[:]` crea una **copia**. |
| 5 | `['x']` y luego `['x', 'y']` | El valor de un argumento por defecto se crea una sola vez, cuando se define la función, así que todas las llamadas comparten la misma lista. Es un error clásico. |
| 6 | `a a ana 6` | La indexación empieza en 0; `-1` es el último elemento; la rebanada `[1:4]` toma los índices 1, 2, 3. |
| 7 | `{'h': 1, 'e': 1, 'l': 2, 'o': 1}` | `dict.get(key, default)` devuelve el valor por defecto cuando falta la clave. Los diccionarios conservan el orden de inserción. |
| 8 | `120 1` | Recursión: `f(5) = 5·4·3·2·1`. El caso base `n <= 1` también cubre `f(0)`. |
| 9 | `6` | 10 → 5 → 16 → 8 → 4 → 2 → 1. Cuenta las iteraciones del bucle, no los valores. |
| 10 | `False True` | `0.1 + 0.2` es `0.30000000000000004` porque las computadoras almacenan los decimales de forma aproximada, en punto flotante binario (Módulo 09). Nunca compares floats con `==`. |
| 11 | `positive`, luego `checked`, luego `None` | `return` termina la función de inmediato. La rama `x > 10` nunca puede ejecutarse porque cualquier `x > 10` ya cumplió `x > 0`. Una función que llega al final sin `return` devuelve `None`. |
| 12 | `None [1, 2, 3] [3, 2, 1]` | `list.sort()` ordena en el lugar y devuelve `None`. `sorted()` devuelve una lista nueva. Confundirlos es un error muy común de la IA. |
