// Restricción de privilegios: servicio-factura usa su propio usuario,
// con permiso de lectura/escritura solo en la base "facturas".
db = db.getSiblingDB('facturas');
db.createUser({
  user: process.env.FACTURA_DB_USER,
  pwd: process.env.FACTURA_DB_PASSWORD,
  roles: [{ role: 'readWrite', db: 'facturas' }]
});
