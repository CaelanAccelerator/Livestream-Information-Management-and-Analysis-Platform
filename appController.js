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
// VIEWER endpoints

// sign up a new viewer
router.post('/signup', async (req, res) => {
    const { username, password, tierFee } = req.body;
    const result = await appService.registerViewer(username, password, tierFee);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// log in a viewer
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const viewer = await appService.loginViewer(username, password);
    if (viewer) {
        res.json({ success: true, data: viewer });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

// get all viewers
router.get('/viewers', async (req, res) => {
    const viewers = await appService.fetchAllViewers();
    res.json({ data: viewers });
});

// get a single viewer by username
router.get('/viewers/:username', async (req, res) => {
    const { username } = req.params;
    const viewer = await appService.fetchViewerByUsername(username);
    if (viewer) {
        res.json({ success: true, data: viewer });
    } else {
        res.status(404).json({ success: false, message: 'Viewer not found' });
    }
});

// update viewer password
router.post('/viewers/update', async (req, res) => {
    const { username, password } = req.body;
    const result = await appService.updateViewer(username, password);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// delete a viewer
router.post('/viewers/delete', async (req, res) => {
    const { username } = req.body;
    const result = await appService.deleteViewer(username);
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