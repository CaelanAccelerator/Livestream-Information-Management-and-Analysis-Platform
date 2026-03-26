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
// LIVESTREAMER endpoints

// get all livestreamers
router.get('/livestreamers', async (req, res) => {
    const livestreamers = await appService.fetchAllLivestreamers();
    res.json({ data: livestreamers });
});

// get a single livestreamer by channelName
router.get('/livestreamers/:channelName', async (req, res) => {
    const { channelName } = req.params;
    const livestreamer = await appService.fetchLivestreamerByChannel(channelName);
    if (livestreamer) {
        res.json({ success: true, data: livestreamer });
    } else {
        res.status(404).json({ success: false, message: 'Livestreamer not found' });
    }
});

// create a new livestreamer channel
router.post('/livestreamers', async (req, res) => {
    const { channelName, subCount, timezone } = req.body;
    const result = await appService.insertLivestreamer(channelName, subCount, timezone);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// update a livestreamer
router.post('/livestreamers/update', async (req, res) => {
    const { channelName, subCount, timezone } = req.body;
    const result = await appService.updateLivestreamer(channelName, subCount, timezone);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// delete a livestreamer
router.post('/livestreamers/delete', async (req, res) => {
    const { channelName } = req.body;
    const result = await appService.deleteLivestreamer(channelName);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// ----------------------------------------------------------
// LIVESTREAM endpoints

// get all livestreams
router.get('/streams', async (req, res) => {
    const streams = await appService.fetchAllLivestreams();
    res.json({ data: streams });
});

// get a single livestream by streamID
router.get('/streams/:streamID', async (req, res) => {
    const { streamID } = req.params;
    const stream = await appService.fetchLivestreamById(streamID);
    if (stream) {
        res.json({ success: true, data: stream });
    } else {
        res.status(404).json({ success: false, message: 'Stream not found' });
    }
});

// get all streams by a channel
router.get('/livestreamers/:channelName/streams', async (req, res) => {
    const { channelName } = req.params;
    const streams = await appService.fetchStreamsByChannel(channelName);
    res.json({ data: streams });
});

// create a new livestream
router.post('/createStream', async (req, res) => {
    const { streamID, streamName, channelName, viewCount, duration, genreName } = req.body;
    const result = await appService.insertLivestream(streamID, streamName, channelName, viewCount, duration, genreName);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// update a livestream
router.post('/streams/update', async (req, res) => {
    const { streamID, streamName, viewCount } = req.body;
    const result = await appService.updateLivestream(streamID, streamName, viewCount);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// delete a livestream
router.post('/streams/delete', async (req, res) => {
    const { streamID } = req.body;
    const result = await appService.deleteLivestream(streamID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// ----------------------------------------------------------
// VOD endpoints

// get all VODs
router.get('/videos', async (req, res) => {
    const vods = await appService.fetchAllVODs();
    res.json({ data: vods });
});

// get a single VOD by mediaID
router.get('/videos/:mediaID', async (req, res) => {
    const { mediaID } = req.params;
    const vod = await appService.fetchVODById(mediaID);
    if (vod) {
        res.json({ success: true, data: vod });
    } else {
        res.status(404).json({ success: false, message: 'VOD not found' });
    }
});

// get all VODs by a channel
router.get('/livestreamers/:channelName/videos', async (req, res) => {
    const { channelName } = req.params;
    const vods = await appService.fetchVODsByChannel(channelName);
    res.json({ data: vods });
});

// insert a new VOD (also inserts into MediaNormalized first)
router.post('/videos', async (req, res) => {
    const { mediaID, name, uploadDate, duration, genreName, uploadStreamer } = req.body;
    const result = await appService.insertVOD(mediaID, name, uploadDate, duration, genreName, uploadStreamer);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// delete a VOD
router.post('/videos/delete', async (req, res) => {
    const { mediaID } = req.body;
    const result = await appService.deleteVOD(mediaID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// ----------------------------------------------------------
// MOVIE endpoints

// get all movies
router.get('/movies', async (req, res) => {
    const movies = await appService.fetchAllMovies();
    res.json({ data: movies });
});

// get a single movie by mediaID
router.get('/movies/:mediaID', async (req, res) => {
    const { mediaID } = req.params;
    const movie = await appService.fetchMovieById(mediaID);
    if (movie) {
        res.json({ success: true, data: movie });
    } else {
        res.status(404).json({ success: false, message: 'Movie not found' });
    }
});

// insert a new movie
router.post('/movies', async (req, res) => {
    const { mediaID, name, uploadDate, duration, genreName } = req.body;
    const result = await appService.insertMovie(mediaID, name, uploadDate, duration, genreName);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// delete a movie
router.post('/movies/delete', async (req, res) => {
    const { mediaID } = req.body;
    const result = await appService.deleteMovie(mediaID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});


// ----------------------------------------------------------
// SHOW + EPISODE endpoints

// get all shows
router.get('/shows', async (req, res) => {
    const shows = await appService.fetchAllShows();
    res.json({ data: shows });
});

// get a single show by showID
router.get('/shows/:showID', async (req, res) => {
    const { showID } = req.params;
    const show = await appService.fetchShowById(showID);
    if (show) {
        res.json({ success: true, data: show });
    } else {
        res.status(404).json({ success: false, message: 'Show not found' });
    }
});

// get all episodes for a show
router.get('/shows/:showID/episodes', async (req, res) => {
    const { showID } = req.params;
    const episodes = await appService.fetchEpisodesByShow(showID);
    res.json({ data: episodes });
});

// insert a new show
router.post('/shows', async (req, res) => {
    const { showID, showName, numberOfEpisodes, genreName } = req.body;
    const result = await appService.insertShow(showID, showName, numberOfEpisodes, genreName);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// insert a new episode
router.post('/episodes', async (req, res) => {
    const { mediaID, name, uploadDate, duration, episodeNumber, showID } = req.body;
    const result = await appService.insertEpisode(mediaID, name, uploadDate, duration, episodeNumber, showID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// ----------------------------------------------------------
// CHATROOM + MESSAGE endpoints

// get chatroom for a stream
router.get('/streams/:streamID/chatroom', async (req, res) => {
    const { streamID } = req.params;
    const chatroom = await appService.fetchChatroomByStream(streamID);
    if (chatroom) {
        res.json({ success: true, data: chatroom });
    } else {
        res.status(404).json({ success: false, message: 'Chatroom not found' });
    }
});

// create a chatroom for a stream
router.post('/chatrooms', async (req, res) => {
    const { chatRoomID, chatRules, createdDate, streamID } = req.body;
    const result = await appService.insertChatroom(chatRoomID, chatRules, createdDate, streamID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// get all messages in a chatroom
router.get('/chatrooms/:chatRoomID/messages', async (req, res) => {
    const { chatRoomID } = req.params;
    const messages = await appService.fetchMessagesByChatroom(chatRoomID);
    res.json({ data: messages });
});

// post a message to a chatroom
router.post('/chatrooms/:chatRoomID/messages', async (req, res) => {
    const { chatRoomID } = req.params;
    const { time, contents, sender } = req.body;
    const result = await appService.insertMessage(chatRoomID, time, contents, sender);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// ----------------------------------------------------------
// SUBSCRIBE endpoints

// get all channels a viewer subscribes to
router.get('/viewers/:username/subscriptions', async (req, res) => {
    const { username } = req.params;
    const subs = await appService.fetchSubscriptionsByViewer(username);
    res.json({ data: subs });
});

// subscribe to a channel
router.post('/subscribe', async (req, res) => {
    const { username, channelName } = req.body;
    const result = await appService.insertSubscription(username, channelName);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// unsubscribe from a channel
router.post('/unsubscribe', async (req, res) => {
    const { username, channelName } = req.body;
    const result = await appService.deleteSubscription(username, channelName);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});


// ----------------------------------------------------------
// MODERATOR endpoints

// get all moderators for a stream
router.get('/streams/:streamID/moderators', async (req, res) => {
    const { streamID } = req.params;
    const mods = await appService.fetchModeratorsByStream(streamID);
    res.json({ data: mods });
});

// assign a moderator to a stream
router.post('/moderates', async (req, res) => {
    const { moderatorUsername, streamID } = req.body;
    const result = await appService.insertModerator(moderatorUsername, streamID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// remove a moderator from a stream
router.post('/moderates/delete', async (req, res) => {
    const { moderatorUsername, streamID } = req.body;
    const result = await appService.deleteModerator(moderatorUsername, streamID);
    if (result) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});


// ----------------------------------------------------------
// GENRE endpoints

// get all genres
router.get('/genres', async (req, res) => {
    const genres = await appService.fetchAllGenres();
    res.json({ data: genres });
});

// Required 10 queries
// Q1: INSERT — insert a new VOD (affects MediaNormalized + VODs)
router.post('/requirement/insert', async (req, res) => {
    const { mediaID, name, uploadDate, duration, genreName, uploadStreamer } = req.body;
    const result = await appService.insertVODWithValidation(mediaID, name, uploadDate, duration, genreName, uploadStreamer);
    if (result.success) {
        res.status(200).json({ success: true });
    } else {
        res.status(400).json({ success: false, message: result.error });
    }
});
 
// Q2: UPDATE — update any non-PK attributes of a Livestream
router.post('/requirement/update', async (req, res) => {
    const { streamID, updates } = req.body;
    const result = await appService.updateLivestreamFlexiblely(streamID, updates);
    if (result.success) {
        res.status(201).json({ success: true });
    } else {
        res.status(400).json({ success: false, message: result.error });
    }
});
 
// Q3: DELETE — already served by POST /viewers/delete
 
// Q4: SELECTION — dynamic AND/OR search on Show
router.post('/requirement/select', async (req, res) => {
    const { conditions } = req.body;
    const result = await appService.selectShowsByCondition(conditions);
    if (typeof result === 'string') {
        res.status(400).json({ success: false, data: result });
    } else {
        res.status(200).json({ success: true, data: result });
    }
});
 
// Q5: PROJECTION — choose columns from Genre
router.post('/requirement/project', async (req, res) => {
    const { selectedAttributes } = req.body;
    const result = await appService.projectGenre(selectedAttributes);
    res.status(200).json({ success: true, columns: result.columns, data: result.rows });
});
 
// Q6: JOIN — find subscribers of a channal with their tier info
router.get('/requirement/join/:channelName', async (req, res) => {
    const { channelName } = req.params;
    const result = await appService.joinSubscribersByChannel(channelName);
    res.status(200).json({ success: true, data: result });
});
 
// Q7: GROUP BY — average views per genre
router.get('/requirement/groupBy', async (req, res) => {
    const result = await appService.aggregateAvgViewsByGenre();
    res.status(200).json({ success: true, data: result });
});
 
// Q8: HAVING — channels with fewer than 10 streams
router.get('/requirement/having', async (req, res) => {
    const result = await appService.aggregateChannelsHavingMultipleStreams();
    res.status(200).json({ success: true, data: result });
});
 
// Q9: NESTED AGGREGATION — channel(s) with highest average views
router.get('/requirement/nested-aggregation', async (req, res) => {
    const result = await appService.nestedAggregationTopChannels();
    res.status(200).json({ success: true, data: result });
});
 
// Q10: DIVISION — viewers who subscribe to ALL channels
router.get('/requirement/division', async (req, res) => {
    const result = await appService.divisionViewersAllStreamers();
    res.status(200).json({ success: true, data: result });
});

<<<<<<< HEAD













































router.get('/tiers', async (req, res) => {
    const tiers = await appService.fetchAllTiers();
    if (tiers) {
        res.json({ success: true, data: tiers });
    } else {
        res.status(500).json({ success: false, message: "Could not fetch tiers" });
    }
});
































=======
>>>>>>> 2ea9753bdc7cf5fb7bfd60a35cf937dc0b0ada0b
module.exports = router;