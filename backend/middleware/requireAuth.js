const jwt = require('jsonwebtoken');
const User = require('../models/userModel')


const requireAuth = async(req, res, next) => {
    //verify authentication
    const {authorization} = req.headers

    if(!authorization || !authorization.startsWith('Bearer ')){
        return res.status(401).json({error:"Authentication token required"})
    }

    const token = authorization.split(' ')[1]
    if(!token){
        return res.status(401).json({error:"Authentication token required"})
    }

    try{
        const {_id} = jwt.verify(token, process.env.SECRET)

        req.user = await User.findOne({_id}).select('_id')
        if(!req.user){
            return res.status(401).json({error:'Request is not authorised'})
        }
        next()

    }catch(error){
        console.log(error)
        res.status(401).json({error:'Request is not authorised'})
        
    }
}

module.exports = requireAuth