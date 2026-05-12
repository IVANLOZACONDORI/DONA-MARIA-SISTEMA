INSERT INTO users(nombre,username,password_hash,role) VALUES('Administradora Doña María','mariatiendapro@gmail.com',crypt('123456', gen_salt('bf')),'admin'),('Operador Caja','caja@donamaria.local',crypt('caja123', gen_salt('bf')),'operador');
INSERT INTO categories(nombre,descripcion) VALUES('Abarrotes','Productos de primera necesidad'),('Bebidas','Gaseosas, jugos y agua'),('Lácteos','Leche, yogurt y derivados'),('Limpieza','Productos para limpieza del hogar');
INSERT INTO suppliers(nombre,nit,telefono,direccion,email) VALUES('Proveedor Kollasuyo','123456','70123456','La Paz','ventas@proveedor.bo');
INSERT INTO products(codigo,nombre,category_id,unidad,precio_compra,precio_venta,stock,stock_minimo,fecha_vencimiento) VALUES
('ARR-001','Arroz Grano de Oro 1kg',1,'bolsa',7.50,9.00,30,5,'2026-12-31'),
('AZU-001','Azúcar Guabirá 1kg',1,'bolsa',6.00,7.50,25,5,'2026-12-31'),
('ACE-001','Aceite Favorita 1L',1,'botella',14.00,17.00,18,5,'2026-11-30'),
('COC-002','Gaseosa 2L',2,'botella',9.00,12.00,15,4,'2026-08-30'),
('LEC-001','Leche Gloria Entera 1L',3,'caja',5.00,6.50,10,6,current_date+interval '8 days'),
('YOG-001','Yogurt Frutado 200ml',3,'unidad',3.00,4.50,7,5,current_date+interval '5 days'),
('QUE-001','Queso Fresco 500g',3,'unidad',12.00,16.00,3,5,current_date+interval '12 days');
