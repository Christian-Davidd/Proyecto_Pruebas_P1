-- Seed: métodos de pago
INSERT INTO metodo_pago (nombre, descripcion) VALUES
  ('Efectivo', 'Pago en efectivo'),
  ('Tarjeta de crédito', 'Pago con tarjeta de crédito'),
  ('Tarjeta de débito', 'Pago con tarjeta de débito'),
  ('Transferencia bancaria', 'Pago por transferencia bancaria')
ON CONFLICT (nombre) DO NOTHING;

-- Seed: clientes
INSERT INTO cliente (nombre, apellido, cedula, telefono, correo, direccion) VALUES
  ('Carlos', 'Mendoza', '1712345678', '0991234567', 'carlos.mendoza@email.com', 'Av. Amazonas N34-56, Quito'),
  ('María', 'López', '0923456789', '0987654321', 'maria.lopez@email.com', 'Calle Boyacá 1234, Guayaquil'),
  ('Andrés', 'García', '1804567890', '0976543210', 'andres.garcia@email.com', 'Bolívar 5-67, Ambato'),
  ('Lucía', 'Torres', '0105678901', '0965432109', 'lucia.torres@email.com', 'Gran Colombia 12-45, Cuenca'),
  ('Pedro', 'Ramírez', '1306789012', '0954321098', 'pedro.ramirez@email.com', 'Sucre 8-90, Portoviejo')
ON CONFLICT (cedula) DO NOTHING;

-- Seed: platos
INSERT INTO plato (nombre, descripcion, precio, categoria) VALUES
  ('Ceviche de camarón', 'Ceviche fresco con camarones, limón y cebolla', 8.50, 'Entradas'),
  ('Empanadas de verde', 'Empanadas de plátano verde rellenas de queso', 4.00, 'Entradas'),
  ('Seco de pollo', 'Pollo guisado con arroz, menestra y patacones', 12.50, 'Platos Fuertes'),
  ('Lomo saltado', 'Lomo de res salteado con verduras y papas fritas', 14.00, 'Platos Fuertes'),
  ('Encebollado', 'Sopa de pescado con yuca y cebolla encurtida', 6.50, 'Platos Fuertes'),
  ('Jugo de naranja', 'Jugo natural de naranja recién exprimido', 2.50, 'Bebidas'),
  ('Limonada de coco', 'Limonada refrescante con leche de coco', 3.50, 'Bebidas'),
  ('Tres leches', 'Pastel de tres leches con canela', 5.00, 'Postres')
ON CONFLICT DO NOTHING;

-- Seed: facturas
INSERT INTO factura (numero_factura, id_cliente, id_metodo_pago, detalles, subtotal, iva, total) VALUES
  ('FAC-2024-000001', 1, 1,
   '[{"id_plato": 1, "nombre": "Ceviche de camarón", "cantidad": 2, "precio_unitario": 8.50, "subtotal": 17.00},
     {"id_plato": 3, "nombre": "Seco de pollo", "cantidad": 1, "precio_unitario": 12.50, "subtotal": 12.50},
     {"id_plato": 6, "nombre": "Jugo de naranja", "cantidad": 2, "precio_unitario": 2.50, "subtotal": 5.00}]'::jsonb,
   34.50, 4.14, 38.64),
  ('FAC-2024-000002', 3, 2,
   '[{"id_plato": 4, "nombre": "Lomo saltado", "cantidad": 1, "precio_unitario": 14.00, "subtotal": 14.00},
     {"id_plato": 8, "nombre": "Tres leches", "cantidad": 1, "precio_unitario": 5.00, "subtotal": 5.00},
     {"id_plato": 7, "nombre": "Limonada de coco", "cantidad": 1, "precio_unitario": 3.50, "subtotal": 3.50}]'::jsonb,
   22.50, 2.70, 25.20)
ON CONFLICT (numero_factura) DO NOTHING;
