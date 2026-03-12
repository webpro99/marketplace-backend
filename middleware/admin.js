const jwt = require("jsonwebtoken");

const JWT_SECRET = "your_secret_key";

function verifyAdmin(req,res,next){

const authHeader = req.headers["authorization"];

if(!authHeader){
return res.status(403).json({message:"No token"});
}

const token = authHeader.split(" ")[1];

jwt.verify(token,JWT_SECRET,(err,decoded)=>{

if(err){
return res.status(401).json({message:"Invalid token"});
}

if(decoded.role !== "admin"){
return res.status(403).json({message:"Admins only"});
}

req.user = decoded;

next();

});

}

module.exports = verifyAdmin;