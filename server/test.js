import mongoose from 'mongoose';
import Plan from './models/Plan.js';

mongoose.connect('mongodb://localhost:27017/tripcraft')
  .then(async () => {
    const plans = await Plan.find().populate("itinerary.destination");
    console.log(JSON.stringify(plans.map(p => ({
      title: p.title,
      itinerary: p.itinerary
    })), null, 2));
    process.exit(0);
  });
