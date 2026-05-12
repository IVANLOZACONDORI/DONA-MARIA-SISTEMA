require('dotenv').config(); const express=require('express'); const cors=require('cors'); const helmet=require('helmet'); const morgan=require('morgan'); const routes=require('./routes');
const app=express(); app.use(helmet()); app.use(cors()); app.use(express.json({limit:'2mb'})); app.use(morgan('dev')); app.get('/',(_,res)=>res.json({app:'Doña María API',version:'1.0'})); app.use('/api',routes); app.use((err,req,res,next)=>res.status(500).json({message:err.message}));
app.listen(process.env.PORT||4000,()=>console.log('API lista en puerto '+(process.env.PORT||4000)));
