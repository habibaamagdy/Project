const asyncWrapper = require("../middleware/asyncWrapper");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const httpStatusText = require("../utils/httpStatusText");
const AppError = require("../utils/AppError");
const bcrypt = require("bcryptjs");
 const jwt = require("jsonwebtoken");
const generateJWT = require("../utils/generateJWT");

const register = asyncWrapper(async (req, res, next) => {
  console.log("Body from front ",req.body);
  const { name, email, password, age, gender } = req.body;

  if (!name || !email || !password) {
    return next(
      AppError.create(
        "Name, email and password are required",
        400,
        httpStatusText.FAIL
      )
    );
  }
  const oldPatient = await Patient.findOne({email:email});
  if (oldPatient) {
    return next(
      AppError.create("Patient already exists", 400, httpStatusText.FAIL)
    );
  }
  const hashedpassword = await bcrypt.hash(password, 10);

  const newPatient = new Patient({
    name,
    email,
    password: hashedpassword,
    age,
    gender,
  });
// generate JWT tooken 
const token = await generateJWT({ email: newPatient.email, id: newPatient._id });
newPatient.token = token;

  await newPatient.save();
  return res.status(201).json({
    status: httpStatusText.SUCCESS,
    data: { Patient: newPatient },
  });
});

const login = asyncWrapper(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    const error = AppError.create(
      " Email and password are reqired",
      400,
      httpStatusText.FAIL
    );
    return next(error);
  }
  const patient = await Patient.findOne({ email });
  if (!patient) {
    const error = AppError.create(
      " Invalid email or password ",
      400,
      httpStatusText.FAIL
    );
    return next(error);
  }
  const isMatch = await bcrypt.compare(password, patient.password);
  if (!isMatch) {
    const error = AppError.create(
      " Invalid Email or Password",
      401,
      httpStatusText.ERROR
    );
    return next(error);
  } 

  //"Patient logged in successfully"
  else {
        const token = await generateJWT({
          email: patient.email,
          id: patient._id,
        });
    return res.status(200).json({
      status: httpStatusText.SUCCESS,
      data: {token },
    });
  }
});

module.exports = {
  login,
  register,
};
