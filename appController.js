const express = require('express');
const appService = require('./appService');

const router = express.Router();

// ----------------------------------------------------------
// API endpoints
// Modify or extend these routes based on your project's needs.
router.get('/check-db-connection', async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    if (isConnect) {
        res.send('connected');
    } else {
        res.send('unable to connect');
    }
});

router.get('/demotable', async (req, res) => {
    const tableContent = await appService.fetchDemotableFromDb();
    res.json({data: tableContent});
});

router.post("/initiate-demotable", async (req, res) => {
    const initiateResult = await appService.initiateDemotable();
    if (initiateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/insert-demotable", async (req, res) => {
    const { id, name } = req.body;
    const insertResult = await appService.insertDemotable(id, name);
    if (insertResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.post("/update-name-demotable", async (req, res) => {
    const { oldName, newName } = req.body;
    const updateResult = await appService.updateNameDemotable(oldName, newName);
    if (updateResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

router.get('/count-demotable', async (req, res) => {
    const tableCount = await appService.countDemotable();
    if (tableCount >= 0) {
        res.json({ 
            success: true,  
            count: tableCount
        });
    } else {
        res.status(500).json({ 
            success: false, 
            count: tableCount
        });
    }
});

// ----------------------------------------------------------
// USERS endpoints

// register a new user
('/users/register', async (req, res) => {
    const { username, email, password } = req.body;
    const result = await appService.registerUser(username, email, password);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// login
router.post('/users/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await appService.loginUser(email, password);
    if (user) {
        res.json({ success: true, data: user });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

// get all users
router.get('/users', async (req, res) => {
    const users = await appService.fetchAllUsers();
    res.json({ data: users });
});

// get a single user by ID
router.get('/users/:id', async (req, res) => {
    const { id } = req.params;
    const user = await appService.fetchUserById(id);
    if (user) {
        res.json({ success: true, data: user });
    } else {
        res.status(404).json({ success: false, message: 'User not found' });
    }
});

// update a user's username or email
router.post('/users/update', async (req, res) => {
    const { id, username, email } = req.body;
    const result = await appService.updateUser(id, username, email);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// delete a user
router.post('/users/delete', async (req, res) => {
    const { id } = req.body;
    const result = await appService.deleteUser(id);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// ----------------------------------------------------------
// POSTS endpoints

// create a new post
router.post('/posts', async (req, res) => {
    const { title, content, userID } = req.body;
    const result = await appService.insertPost(title, content, userID);
    if (result){
        res.json({ success : true });
    } else {
        res.status(500).json({ success : false });
    }
});

// get all posts
router.get('/posts', async (req, res) => {
    const posts = await appService.fetchAllPosts();
    res.json({data: posts});
});



module.exports = router;