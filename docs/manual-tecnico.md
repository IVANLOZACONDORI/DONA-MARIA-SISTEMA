# Manual técnico breve

Arquitectura: cliente web estático + API REST Node/Express + PostgreSQL.

Módulos: autenticación, productos, proveedores, compras, ventas, pagos, alertas y reportes.

La interfaz muestra el usuario activo en la parte superior derecha. Las alertas de productos por vencer aparecen como mensaje superior del sistema. Los métodos de pago disponibles son efectivo y QR.

Base de datos: tablas users, categories, suppliers, customers, products, purchases, purchase_details, sales, sale_details y expenses.
