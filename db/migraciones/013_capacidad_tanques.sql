-- Capacidad nominal de los tanques pequeños (visita a planta del 10-DIC-2026).
-- En el recorrido, planta dio 8.000 barriles para el 101 y el 102 (ya cargados en 007), unos 800
-- barriles para cada tanque pequeño y 20.000 barriles de capacidad total de almacenamiento:
-- 2 × 8.000 + 5 × 800 = 20.000. Las tablas de aforo de estos cinco tanques llegan a 803–810 bl,
-- lo que confirma la cifra. El 110 (sedimentos) no se mide y queda sin capacidad.
-- Los avisos «por confirmar» del 105, 111 y 112 son por otras razones (KAM-19) y no se tocan.
UPDATE tanques SET capacidad_nominal_bl = 800 WHERE id IN ('103', '104', '105', '111', '112');
