const {
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
  GraphQLFloat,
  GraphQLID,
  GraphQLList,
  GraphQLNonNull,
  GraphQLInputObjectType,
  GraphQLBoolean,
} = require('graphql');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const UserModelUnique = require('../models/user.model');
const EmployeeModelUnique = require('../models/employee.model');
const configureCloudinaryUnique = require('../config/cloudinary');

const cloudinaryInstanceUnique = configureCloudinaryUnique();

const UserTypeUnique = new GraphQLObjectType({
  name: 'User',
  fields: () => ({
    id: { type: GraphQLID },
    username: { type: GraphQLString },
    email: { type: GraphQLString },
    created_at: { type: GraphQLString },
    updated_at: { type: GraphQLString },
  }),
});

const EmployeeTypeUnique = new GraphQLObjectType({
  name: 'Employee',
  fields: () => ({
    id: { type: GraphQLID },
    first_name: { type: GraphQLString },
    last_name: { type: GraphQLString },
    email: { type: GraphQLString },
    gender: { type: GraphQLString },
    designation: { type: GraphQLString },
    salary: { type: GraphQLFloat },
    date_of_joining: { type: GraphQLString },
    department: { type: GraphQLString },
    employee_photo: { type: GraphQLString },
    created_at: { type: GraphQLString },
    updated_at: { type: GraphQLString },
  }),
});

const AuthPayloadTypeUnique = new GraphQLObjectType({
  name: 'AuthPayload',
  fields: () => ({
    token: { type: GraphQLString },
    user: { type: UserTypeUnique },
    message: { type: GraphQLString },
  }),
});

const DeleteResponseTypeUnique = new GraphQLObjectType({
  name: 'DeleteResponse',
  fields: () => ({
    success: { type: GraphQLBoolean },
    message: { type: GraphQLString },
  }),
});

const SignupInputTypeUnique = new GraphQLInputObjectType({
  name: 'SignupInput',
  fields: () => ({
    username: { type: new GraphQLNonNull(GraphQLString) },
    email: { type: new GraphQLNonNull(GraphQLString) },
    password: { type: new GraphQLNonNull(GraphQLString) },
  }),
});

const LoginInputTypeUnique = new GraphQLInputObjectType({
  name: 'LoginInput',
  fields: () => ({
    usernameOrEmail: { type: new GraphQLNonNull(GraphQLString) },
    password: { type: new GraphQLNonNull(GraphQLString) },
  }),
});

const EmployeeInputTypeUnique = new GraphQLInputObjectType({
  name: 'EmployeeInput',
  fields: () => ({
    first_name: { type: new GraphQLNonNull(GraphQLString) },
    last_name: { type: new GraphQLNonNull(GraphQLString) },
    email: { type: new GraphQLNonNull(GraphQLString) },
    gender: { type: GraphQLString },
    designation: { type: new GraphQLNonNull(GraphQLString) },
    salary: { type: new GraphQLNonNull(GraphQLFloat) },
    date_of_joining: { type: new GraphQLNonNull(GraphQLString) },
    department: { type: new GraphQLNonNull(GraphQLString) },
    employee_photo: { type: GraphQLString },
  }),
});

const EmployeeUpdateInputTypeUnique = new GraphQLInputObjectType({
  name: 'EmployeeUpdateInput',
  fields: () => ({
    first_name: { type: GraphQLString },
    last_name: { type: GraphQLString },
    email: { type: GraphQLString },
    gender: { type: GraphQLString },
    designation: { type: GraphQLString },
    salary: { type: GraphQLFloat },
    date_of_joining: { type: GraphQLString },
    department: { type: GraphQLString },
    employee_photo: { type: GraphQLString },
  }),
});

async function uploadEmployeePhotoUnique(photoInput) {
  if (!photoInput || !cloudinaryInstanceUnique) return null;

  const uploadResult = await cloudinaryInstanceUnique.uploader.upload(photoInput, {
    folder: 'comp3133_assignment1_employees',
  });

  return uploadResult.secure_url;
}

function generateJwtTokenUnique(user) {
  const secret = process.env.JWT_SECRET || 'defaultsecret';
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
    },
    secret,
    { expiresIn }
  );
}

function requireAuthUnique(context) {
  if (!context || !context.user) {
    throw new Error('Authentication required');
  }
}

const RootQueryUnique = new GraphQLObjectType({
  name: 'RootQueryType',
  fields: {
    loginUser: {
      type: AuthPayloadTypeUnique,
      args: {
        input: { type: new GraphQLNonNull(LoginInputTypeUnique) },
      },
      async resolve(_, { input }) {
        const { usernameOrEmail, password } = input;

        const foundUser =
          (await UserModelUnique.findOne({ username: usernameOrEmail })) ||
          (await UserModelUnique.findOne({ email: usernameOrEmail }));

        if (!foundUser) {
          throw new Error('Invalid credentials');
        }

        const isMatch = await bcrypt.compare(password, foundUser.password);

        if (!isMatch) {
          throw new Error('Invalid credentials');
        }

        const token = generateJwtTokenUnique(foundUser);

        return {
          token,
          user: foundUser,
          message: 'Login successful',
        };
      },
    },
    getAllEmployees: {
      type: new GraphQLList(EmployeeTypeUnique),
      resolve: async (_, __, context) => {
        requireAuthUnique(context);
        return EmployeeModelUnique.find().sort({ created_at: -1 });
      },
    },
    getEmployeeById: {
      type: EmployeeTypeUnique,
      args: {
        eid: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: async (_, { eid }, context) => {
        requireAuthUnique(context);
        const emp = await EmployeeModelUnique.findById(eid);
        if (!emp) {
          throw new Error('Employee not found');
        }
        return emp;
      },
    },
    searchEmployeesByDesignationOrDepartment: {
      type: new GraphQLList(EmployeeTypeUnique),
      args: {
        designation: { type: GraphQLString },
        department: { type: GraphQLString },
      },
      resolve: async (_, args, context) => {
        requireAuthUnique(context);
        const query = {};

        if (args.designation) {
          query.designation = args.designation;
        }
        if (args.department) {
          query.department = args.department;
        }

        if (!query.designation && !query.department) {
          throw new Error('Provide at least designation or department');
        }

        return EmployeeModelUnique.find(query);
      },
    },
  },
});

const MutationUnique = new GraphQLObjectType({
  name: 'Mutation',
  fields: {
    signupUser: {
      type: AuthPayloadTypeUnique,
      args: {
        input: { type: new GraphQLNonNull(SignupInputTypeUnique) },
      },
      async resolve(_, { input }) {
        const { username, email, password } = input;

        const existingUser = await UserModelUnique.findOne({
          $or: [{ username }, { email }],
        });

        if (existingUser) {
          throw new Error('Username or email already exists');
        }

        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long');
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await UserModelUnique.create({
          username,
          email,
          password: hashedPassword,
        });

        const token = generateJwtTokenUnique(newUser);

        return {
          token,
          user: newUser,
          message: 'Signup successful',
        };
      },
    },
    addEmployee: {
      type: EmployeeTypeUnique,
      args: {
        input: { type: new GraphQLNonNull(EmployeeInputTypeUnique) },
      },
      async resolve(_, { input }, context) {
        requireAuthUnique(context);

        if (input.salary < 1000) {
          throw new Error('Salary must be at least 1000');
        }

        const existingEmployee = await EmployeeModelUnique.findOne({ email: input.email });
        if (existingEmployee) {
          throw new Error('Employee with this email already exists');
        }

        const empData = { ...input };

        if (input.date_of_joining) {
          empData.date_of_joining = new Date(input.date_of_joining);
        }

        if (input.employee_photo) {
          const uploadedUrl = await uploadEmployeePhotoUnique(input.employee_photo);
          if (uploadedUrl) {
            empData.employee_photo = uploadedUrl;
          }
        }

        const createdEmployee = await EmployeeModelUnique.create(empData);
        return createdEmployee;
      },
    },
    updateEmployeeById: {
      type: EmployeeTypeUnique,
      args: {
        eid: { type: new GraphQLNonNull(GraphQLID) },
        input: { type: new GraphQLNonNull(EmployeeUpdateInputTypeUnique) },
      },
      async resolve(_, { eid, input }, context) {
        requireAuthUnique(context);

        const updateData = { ...input };

        if (typeof input.salary === 'number' && input.salary < 1000) {
          throw new Error('Salary must be at least 1000');
        }

        if (input.date_of_joining) {
          updateData.date_of_joining = new Date(input.date_of_joining);
        }

        if (input.employee_photo) {
          const uploadedUrl = await uploadEmployeePhotoUnique(input.employee_photo);
          if (uploadedUrl) {
            updateData.employee_photo = uploadedUrl;
          }
        }

        const updatedEmployee = await EmployeeModelUnique.findByIdAndUpdate(eid, updateData, {
          new: true,
        });

        if (!updatedEmployee) {
          throw new Error('Employee not found');
        }

        return updatedEmployee;
      },
    },
    deleteEmployeeById: {
      type: DeleteResponseTypeUnique,
      args: {
        eid: { type: new GraphQLNonNull(GraphQLID) },
      },
      async resolve(_, { eid }, context) {
        requireAuthUnique(context);

        const deleted = await EmployeeModelUnique.findByIdAndDelete(eid);

        if (!deleted) {
          throw new Error('Employee not found');
        }

        return {
          success: true,
          message: 'Employee deleted successfully',
        };
      },
    },
  },
});

const schemaUnique = new GraphQLSchema({
  query: RootQueryUnique,
  mutation: MutationUnique,
});

module.exports = schemaUnique;
