# Laboratorio T5: detective de registros

Genera el registro y luego responde cada pregunta **solo con herramientas de línea de comandos**: `rg`, `grep`, `jq`, `sort`, `uniq`, `cut`, `wc`, `head`, `tail`, `awk`, `sed`. Nada de Python, hojas de cálculo ni editores. Para cada pregunta, anota en `commands.md` el **comando que usaste**, además de la respuesta.

```bash
python3 make_logs.py                 # writes app.log.jsonl (12,000 lines, synthetic)
```

(Términos: *JSON* es un formato de texto con campos con nombre; la *semilla* (seed) es un número que hace repetible la generación aleatoria; `ts` es una marca de tiempo; *status* es el código de resultado HTTP, p. ej. 503 = servicio no disponible, 429 = demasiadas solicitudes; la *latencia* es lo que tardó una solicitud, en milisegundos; *p50/mediana* es el valor central. Consulta los términos clave del README.)

Cada línea es un objeto JSON:

```json
{"ts":"2026-03-14T09:00:00.543Z","level":"INFO","service":"api-3","method":"GET","path":"/v1/events/{id}/seats","status":200,"latency_ms":40,"user":"u0663","request_id":"req-6b8e7aa6e9","msg":"ok"}
```

## Preguntas

Escribe las respuestas en `my_answers.txt`, una por línea, con el formato `N: respuesta`.

1. ¿Cuántas líneas tienen el nivel `ERROR`?
2. ¿Qué servicio devolvió más respuestas `503`?
3. ¿En qué minuto (`HH:MM`) aparece el primer `503`?
4. ¿Qué usuario recibió más respuestas `429` (límite de tasa excedido), y cuántas? Formato: `usuario cantidad`.
5. Las 3 rutas con más respuestas 5xx, de mayor a menor, separadas por comas.
6. El mayor `latency_ms` del archivo y su `request_id`. Formato: `latencia request_id`.
7. ¿Cuántos usuarios distintos hicieron al menos una solicitud?
8. La latencia mediana de `GET /v1/events`. (Si la cantidad es par, usa el menor de los dos valores centrales.)
9. ¿Cuántas respuestas `500` hay y qué mensaje comparten todas? Formato: `cantidad mensaje`.
10. Solicitudes por hora. Formato: `09 N, 10 N, 11 N`.
11. ¿Cuáles son el método, la ruta y el estado de la solicitud de la línea 6001? Formato: `MÉTODO ruta estado`.
12. ★ ¿Qué porcentaje de las solicitudes de `api-2` entre las 11:20 (inclusive) y las 11:45 (exclusive) devolvió un estado 5xx? Redondea a un porcentaje entero. Formato: `43%`.

Después, compruébalo tú mismo:

```bash
python3 check_answers.py app.log.jsonl my_answers.txt
```

## Parte 2: la ronda con IA

1. Elige tres preguntas que te hayan resultado difíciles. Pide a tu modelo local un pipeline de una línea que responda cada una. **Antes de ejecutar nada**, anota lo que esperas que produzca cada etapa de su pipeline.
2. Ejecuta sus pipelines. ¿Dieron la respuesta correcta? Fallos comunes que debes buscar: `uniq -c` sin un `sort` previo, `grep 503` que coincide con una latencia de 1503, `sort` sin `-n` con números, filtros de `jq` que descartan las líneas con campos ausentes y medianas calculadas con un error de uno.
3. Genera un segundo registro con `python3 make_logs.py --seed 99 --out other.jsonl`. ¿Siguen dando respuestas correctas *tus* comandos con él? ¿Y los de la IA? (Un comando que solo funciona con un archivo es una respuesta escrita a mano.)

## Parte 3: cuenta la historia

En cinco oraciones o menos, escribe el resumen del incidente que describen estos registros: qué se rompió, cuándo, dónde, cuánta gravedad tuvo y otra cosa que estaba ocurriendo al mismo tiempo. Respalda cada afirmación con un comando de `commands.md`.

## Entregable

`commands.md`, `my_answers.txt`, la salida del verificador, tus notas de la ronda con IA y el resumen del incidente.
