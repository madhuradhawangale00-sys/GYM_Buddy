const Workout = require('../models/workoutModel')
const mongoose = require('mongoose')

//get all workouts
exports.getWorkouts = async(req,res)=>{
    const user_id = req.user._id.toString()
    const workouts = await Workout.find({user_id}).sort({createdAt: -1})

    res.status(200).json(workouts)
}

//get a single workout by its id
exports.getWorkout = async(req,res)=>{
    const {id} = req.params;
    const user_id = req.user._id.toString();

    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(404).json({error:"No such workout"})
    }

    const workout = await Workout.findOne({_id: id, user_id});
    if(!workout)
        return res.status(404).json({error: "No such workout"})
    res.status(200).json(workout)
}

//create a new workout
exports.createWorkout=async(req,res)=>{
    const user_id = req.user._id.toString()
    const {title,load,reps}= req.body || {};

    let emptyFields = [];

    if(!title || !String(title).trim()){
        emptyFields.push('title')
    }
    if(load === undefined || load === null || String(load).trim() === ''){
        emptyFields.push('load')
    }
    if(reps === undefined || reps === null || String(reps).trim() === ''){
        emptyFields.push('reps')
    }

    if(emptyFields.length>0){
        return res.status(400).json({error: 'Please fill out all the fields!', emptyFields})
    }

    const parsedLoad = Number(load);
    const parsedReps = Number(reps);

    if(Number.isNaN(parsedLoad) || parsedLoad < 0){
        return res.status(400).json({error: 'Load must be 0 or greater.', emptyFields: ['load']})
    }
    if(Number.isNaN(parsedReps) || parsedReps < 1){
        return res.status(400).json({error: 'Reps must be at least 1.', emptyFields: ['reps']})
    }
    
    try{
        const workout = await Workout.create({
            title: String(title).trim(),
            load: parsedLoad,
            reps: parsedReps,
            user_id
        })
        res.status(200).json(workout)
    }catch(error){
         res.status(400).json({error: error.message})
    }
    
}

//delete a workout by id
exports.deleteWorkout = async(req,res)=>{
    const {id} = req.params;
    const user_id = req.user._id.toString();

    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(404).json({error:"No such workout"})
    }

    const workout = await Workout.findOneAndDelete({_id:id, user_id})

    if(!workout){
        return res.status(404).json({error:"No such workout to delete"})

    }
    res.status(200).json(workout)
}

//update a workout by id
exports.updateWorkout = async(req,res)=>{
    const {id} = req.params;
    const user_id = req.user._id.toString();

    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(404).json({error:"No such workout"})
    }

    const updates = {};
    if(req.body?.title !== undefined) updates.title = String(req.body.title).trim();
    if(req.body?.load !== undefined) updates.load = Number(req.body.load);
    if(req.body?.reps !== undefined) updates.reps = Number(req.body.reps);

    const workout = await Workout.findOneAndUpdate(
        {_id:id, user_id},
        updates,
        { new: true, runValidators: true }
    )
    if(!workout){
        return res.status(404).json({error:"No such workout"})

    }
    res.status(200).json(workout)

}
