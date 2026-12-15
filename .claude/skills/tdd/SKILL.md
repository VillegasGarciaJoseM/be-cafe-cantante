---
name: tdd
description: "Ciclo TDD manual (rojo, verde, refactor) con la puerta determinista, sin orquestar subagentes. Para cambios pequeños hechos a mano. Uso - /tdd <paquete> <qué hay que conseguir>"
argument-hint: "<scraper|backend|frontend> <comportamiento a conseguir>"
disable-model-invocation: true
---
Trabaja en **TDD estricto** sobre: $ARGUMENTS

1. **Rojo.** Escribe primero el test (o los tests) que describen el comportamiento pedido, con el estilo de los tests vecinos. Ejecútalo y **comprueba que falla por el motivo correcto** (falta el comportamiento, no un error de sintaxis o import). Para: `scripts/gate.sh <paquete> --no-mutation`. Si ya pasa, el test no prueba nada nuevo: revísalo.
2. **Congela** los tests: `scripts/tests-lock.sh freeze <paquete>`.
3. **Verde.** Implementa lo mínimo en `src/` hasta que pase `scripts/gate.sh <paquete> --no-mutation --verify-tests`. No modifiques los tests congelados; si crees que uno está mal, para y explícalo.
4. **Refactor** con todo en verde.
5. **Mutación sobre lo cambiado**: `scripts/gate.sh <paquete> --changed --verify-tests`. Por cada mutante superviviente: o añades el test que lo mata (y vuelves a congelar), o argumentas en una línea que es equivalente.
6. **Documentación viva**: entrada en `CHANGELOG.md` y, si procede, `docs/ARCHITECTURE.md`, `DATA_MODEL.md`, `DEPENDENCIES.md`.

Código en inglés; docs y mensajes en español. No hagas commit salvo que el usuario lo pida. Resume al final: tests añadidos, mutation score de los ficheros cambiados y documentación tocada.
