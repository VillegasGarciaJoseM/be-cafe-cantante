---
name: story
description: "Crea o refina historias de usuario de Café Cantante a partir de una idea, investigando si hace falta, con criterios de aceptación verificables en docs/stories/. Uso - /story <idea o problema>"
argument-hint: "<idea, problema o historia a refinar>"
disable-model-invocation: true
---
Vas a pedir al subagente **product-owner** que convierta esto en historias:

> $ARGUMENTS

Pasos:
1. Si `$ARGUMENTS` está vacío, pregunta al usuario qué quiere conseguir y para y espera.
2. Invoca con la herramienta **Agent** al subagente `product-owner`. En el prompt incluye: la idea literal del usuario, que lea `docs/stories/BACKLOG.md` y `_TEMPLATE.md`, y que deje las historias con estado `propuesta`.
3. Cuando termine, lee las historias creadas y preséntalas al usuario en breve: ID, título, tamaño, criterios (una línea cada uno) y **preguntas abiertas**.
4. Termina diciendo qué decisiones necesita del usuario. Cuando las responda, actualiza la historia (estado `lista` si ya no quedan preguntas abiertas) y recuerda que se construye con `/factory US-NNN`.

No implementes nada ni toques código: esta skill solo produce historias.
