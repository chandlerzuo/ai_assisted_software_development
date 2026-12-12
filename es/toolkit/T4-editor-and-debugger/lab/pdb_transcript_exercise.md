# Laboratorio T4.4: ejercicio de transcripción de pdb

A continuación hay una sesión **real** de `pdb` sobre [`invoice.py`](invoice.py) en la que cada comando que escribió la persona usuaria se ha reemplazado por `____`. Se muestra la salida que produjo cada comando. Las rutas se han acortado a `/home/student/lab`.

Términos clave: **pdb** es el depurador integrado de Python; el indicador `(Pdb)` significa que está esperando un comando. Un **punto de interrupción (breakpoint)** es una línea donde el programa se pausa. `<module>` y `build_invoice()` en la salida nombran el código que se está ejecutando (una **función** es un grupo de instrucciones con nombre y reutilizable). Un **objeto** es un valor almacenado en memoria; `is` pregunta si dos nombres apuntan exactamente al mismo objeto (no solo a objetos iguales). `__defaults__` es donde Python guarda los valores predeterminados de los argumentos de una función.

Rellena cada espacio en blanco y luego ejecuta tú mismo `python3 -m pdb invoice.py` y escribe tus comandos para comprobarlo. En algunos espacios puede haber más de una respuesta correcta.

```
> /home/student/lab/invoice.py(1)<module>()
-> """Print invoices for three customers.
(Pdb) ____ (1)
Breakpoint 1 at /home/student/lab/invoice.py:20
(Pdb) ____ (2)
> /home/student/lab/invoice.py(20)build_invoice()
-> tax = round(subtotal * TAX_RATE)
(Pdb) ____ (3)
Ana: total $13.61
> /home/student/lab/invoice.py(20)build_invoice()
-> tax = round(subtotal * TAX_RATE)
(Pdb) ____ (4)
'Bo'
(Pdb) ____ (5)
['stapler, 1, 1599']
(Pdb) ____ (6)
3
(Pdb) ____ (7)
[{'name': 'notebook', 'price_cents': 450, 'qty': 2},
 {'name': 'pen', 'price_cents': 120, 'qty': 3},
 {'name': 'stapler', 'price_cents': 1599, 'qty': 1}]
(Pdb) ____ (8)
([{'name': 'notebook', 'qty': 2, 'price_cents': 450}, {'name': 'pen', 'qty': 3, 'price_cents': 120}, {'name': 'stapler', 'qty': 1, 'price_cents': 1599}],)
(Pdb) ____ (9)
True
(Pdb) ____ (10)
```

Preguntas:

1. ¿Por qué el espacio (3) imprimió el total de Ana antes de volver a detenerse?
2. Los espacios (7) y (8) muestran los mismos tres artículos con un orden de claves distinto. ¿Por qué? (Pista: ¿qué comando imprime con formato, y qué hace con las claves de los diccionarios?)
3. ¿Qué demuestra, en una oración, la salida del espacio (9)?
4. ¿Qué único comando te habría mostrado la cadena de llamadas que condujo a la línea 20?

<details>
<summary>Respuestas (inténtalo primero)</summary>

1. `b 20`
2. `c`
3. `c`. Al continuar se ejecutó el resto de la llamada de Ana, incluido el `print` de `main`, hasta que se alcanzó de nuevo el punto de interrupción durante la llamada de Bo.
4. `p customer`
5. `p lines`
6. `p len(items)`
7. `pp items`. `pp` usa `pprint`, que ordena las claves de los diccionarios y reparte las líneas largas en varias; por eso el orden de las claves difiere del de (8).
8. `p build_invoice.__defaults__`
9. `p items is build_invoice.__defaults__[0]`. Demuestra que `items` en la llamada de Bo es el mismo objeto lista que el valor predeterminado de la función, el que llenó la llamada de Ana.
10. `q`

Pregunta 4: `w` (where).
</details>
