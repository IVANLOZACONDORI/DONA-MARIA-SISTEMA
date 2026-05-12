const jwt = require('jsonwebtoken');
function auth(req,res,next){
  const token=(req.headers.authorization||'').replace('Bearer ','');
  if(!token) return res.status(401).json({message:'Token requerido'});
  try{ req.user=jwt.verify(token,process.env.JWT_SECRET); next(); }
  catch(e){ return res.status(401).json({message:'Token inválido o expirado'}); }
}
function permit(...roles){ return (req,res,next)=> roles.includes(req.user?.role)?next():res.status(403).json({message:'Sin permisos'}); }
module.exports={auth,permit};
