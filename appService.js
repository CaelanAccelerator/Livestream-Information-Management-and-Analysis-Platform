const oracledb = require('oracledb');
<<<<<<< HEAD
require('dotenv').config();


// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: process.env.ORACLE_USER,
    password: process.env.ORACLE_PASS,
    connectString: `${process.env.ORACLE_HOST}:${process.env.ORACLE_PORT}/${process.env.ORACLE_DBNAME}`,
=======
const loadEnvFile = require('./utils/envUtil');

const envVariables = loadEnvFile('./.env');

// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
>>>>>>> 2ea9753bdc7cf5fb7bfd60a35cf937dc0b0ada0b
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

<<<<<<< HEAD

// initialize connection pool
async function initializeConnectionPool() {
    try {
        oracledb.initOracleClient({ libDir: process.env.ORACLE_DIR })
=======
// initialize connection pool
async function initializeConnectionPool() {
    try {
>>>>>>> 2ea9753bdc7cf5fb7bfd60a35cf937dc0b0ada0b
        await oracledb.createPool(dbConfig);
        console.log('Connection pool started');
    } catch (err) {
        console.error('Initialization error: ' + err.message);
    }
}

async function closePoolAndExit() {
    console.log('\nTerminating');
    try {
        await oracledb.getPool().close(10); // 10 seconds grace period for connections to finish
        console.log('Pool closed');
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once('SIGTERM', closePoolAndExit)
    .once('SIGINT', closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions, simplifying connection handling.
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection(); // Gets a connection from the default pool 
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// Core functions for database operations
// Modify these functions, especially the SQL queries, based on your project's requirements and design.
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

async function fetchDemotableFromDb() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT * FROM DEMOTABLE');
        return result.rows;
    }).catch(() => {
        return [];
    });
}

async function initiateDemotable() {
    return await withOracleDB(async (connection) => {
        try {
            await connection.execute(`DROP TABLE DEMOTABLE`);
        } catch(err) {
            console.log('Table might not exist, proceeding to create...');
        }

        const result = await connection.execute(`
            CREATE TABLE DEMOTABLE (
                id NUMBER PRIMARY KEY,
                name VARCHAR2(20)
            )
        `);
        return true;
    }).catch(() => {
        return false;
    });
}

async function insertDemotable(id, name) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO DEMOTABLE (id, name) VALUES (:id, :name)`,
            [id, name],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function updateNameDemotable(oldName, newName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE DEMOTABLE SET name=:newName where name=:oldName`,
            [newName, oldName],
            { autoCommit: true }
        );

        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => {
        return false;
    });
}

async function countDemotable() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute('SELECT Count(*) FROM DEMOTABLE');
        return result.rows[0][0];
    }).catch(() => {
        return -1;
    });
}

// ----------------------------------------------------------
// VIEWER functions

async function registerViewer(username, password, tierFee) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO ViewerNormalized (username, password, tierFee) VALUES (:username, :password, :tierFee)`,
            [username, password, tierFee],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function loginViewer(username, password) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT username, tierFee FROM ViewerNormalized WHERE username=:username AND password=:password`,
            [username, password]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function fetchAllViewers() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT username, tierFee FROM ViewerNormalized`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchViewerByUsername(username) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT username, tierFee FROM ViewerNormalized WHERE username=:username`,
            [username]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function updateViewer(username, password) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE ViewerNormalized SET password=:password WHERE username=:username`,
            [password, username],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteViewer(username) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM ViewerNormalized WHERE username=:username`,
            [username],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

// ----------------------------------------------------------
// LIVESTREAMER functions

async function fetchAllLivestreamers() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT channelName, subCount, timezone FROM LivestreamerNormalized`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchLivestreamerByChannel(channelName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT channelName, subCount, timezone FROM LivestreamerNormalized WHERE channelName=:channelName`,
            [channelName]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function insertLivestreamer(channelName, subCount, timezone) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO LivestreamerNormalized (channelName, subCount, timezone) VALUES (:channelName, :subCount, :timezone)`,
            [channelName, subCount, timezone],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function updateLivestreamer(channelName, subCount, timezone) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE LivestreamerNormalized SET subCount=:subCount, timezone=:timezone WHERE channelName=:channelName`,
            [subCount, timezone, channelName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteLivestreamer(channelName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM LivestreamerNormalized WHERE channelName=:channelName`,
            [channelName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

// ----------------------------------------------------------
// LIVESTREAM functions

async function fetchAllLivestreams() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT streamID, streamName, channelName, viewCount, duration, genreName FROM Livestream`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchLivestreamById(streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT streamID, streamName, channelName, viewCount, duration, genreName FROM Livestream WHERE streamID=:streamID`,
            [streamID]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function fetchStreamsByChannel(channelName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT streamID, streamName, viewCount, duration, genreName FROM Livestream WHERE channelName=:channelName`,
            [channelName]
        );
        return result.rows;
    }).catch(() => []);
}

async function insertLivestream(streamID, streamName, channelName, viewCount, duration, genreName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO Livestream (streamID, streamName, channelName, viewCount, duration, genreName) VALUES (:streamID, :streamName, :channelName, :viewCount, :duration, :genreName)`,
            [streamID, streamName, channelName, viewCount, duration, genreName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function updateLivestream(streamID, streamName, viewCount) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `UPDATE Livestream SET streamName=:streamName, viewCount=:viewCount WHERE streamID=:streamID`,
            [streamName, viewCount, streamID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteLivestream(streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM Livestream WHERE streamID=:streamID`,
            [streamID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

// ----------------------------------------------------------
// VOD functions

async function fetchAllVODs() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT v.mediaID, m.name, m.uploadDate, m.duration, v.genreName, v.uploadStreamer
             FROM VODs v JOIN MediaNormalized m ON v.mediaID = m.mediaID`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchVODById(mediaID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT v.mediaID, m.name, m.uploadDate, m.duration, v.genreName, v.uploadStreamer
             FROM VODs v JOIN MediaNormalized m ON v.mediaID = m.mediaID
             WHERE v.mediaID=:mediaID`,
            [mediaID]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function fetchVODsByChannel(channelName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT v.mediaID, m.name, m.uploadDate, m.duration, v.genreName
             FROM VODs v JOIN MediaNormalized m ON v.mediaID = m.mediaID
             WHERE v.uploadStreamer=:channelName`,
            [channelName]
        );
        return result.rows;
    }).catch(() => []);
}

async function insertVOD(mediaID, name, uploadDate, duration, genreName, uploadStreamer) {
    return await withOracleDB(async (connection) => {
        // Insert into MediaNormalized first, then VODs
        await connection.execute(
            `INSERT INTO MediaNormalized (mediaID, name, uploadDate, duration) VALUES (:mediaID, :name, TO_DATE(:uploadDate, 'YYYY-MM-DD'), :duration)`,
            [mediaID, name, uploadDate, duration],
            { autoCommit: false }
        );
        const result = await connection.execute(
            `INSERT INTO VODs (mediaID, genreName, uploadStreamer) VALUES (:mediaID, :genreName, :uploadStreamer)`,
            [mediaID, genreName, uploadStreamer],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteVOD(mediaID) {
    return await withOracleDB(async (connection) => {
        // Deleting from MediaNormalized cascades to VODs
        const result = await connection.execute(
            `DELETE FROM MediaNormalized WHERE mediaID=:mediaID`,
            [mediaID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

// ----------------------------------------------------------
// MOVIE functions

async function fetchAllMovies() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT mo.mediaID, m.name, m.uploadDate, m.duration, mo.genreName
             FROM Movie mo JOIN MediaNormalized m ON mo.mediaID = m.mediaID`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchMovieById(mediaID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT mo.mediaID, m.name, m.uploadDate, m.duration, mo.genreName
             FROM Movie mo JOIN MediaNormalized m ON mo.mediaID = m.mediaID
             WHERE mo.mediaID=:mediaID`,
            [mediaID]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function insertMovie(mediaID, name, uploadDate, duration, genreName) {
    return await withOracleDB(async (connection) => {
        await connection.execute(
            `INSERT INTO MediaNormalized (mediaID, name, uploadDate, duration) VALUES (:mediaID, :name, TO_DATE(:uploadDate, 'YYYY-MM-DD'), :duration)`,
            [mediaID, name, uploadDate, duration],
            { autoCommit: false }
        );
        const result = await connection.execute(
            `INSERT INTO Movie (mediaID, genreName) VALUES (:mediaID, :genreName)`,
            [mediaID, genreName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteMovie(mediaID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM MediaNormalized WHERE mediaID=:mediaID`,
            [mediaID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}


// ----------------------------------------------------------
// SHOW + EPISODE functions

async function fetchAllShows() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT showID, showName, numberOfEpisodes, genreName FROM Show`
        );
        return result.rows;
    }).catch(() => []);
}

async function fetchShowById(showID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT showID, showName, numberOfEpisodes, genreName FROM Show WHERE showID=:showID`,
            [showID]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function fetchEpisodesByShow(showID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT e.mediaID, m.name, m.uploadDate, m.duration, e.episodeNumber
             FROM Episode e JOIN MediaNormalized m ON e.mediaID = m.mediaID
             WHERE e.showID=:showID ORDER BY e.episodeNumber`,
            [showID]
        );
        return result.rows;
    }).catch(() => []);
}

async function insertShow(showID, showName, numberOfEpisodes, genreName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO Show (showID, showName, numberOfEpisodes, genreName) VALUES (:showID, :showName, :numberOfEpisodes, :genreName)`,
            [showID, showName, numberOfEpisodes, genreName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function insertEpisode(mediaID, name, uploadDate, duration, episodeNumber, showID) {
    return await withOracleDB(async (connection) => {
        await connection.execute(
            `INSERT INTO MediaNormalized (mediaID, name, uploadDate, duration) VALUES (:mediaID, :name, TO_DATE(:uploadDate, 'YYYY-MM-DD'), :duration)`,
            [mediaID, name, uploadDate, duration],
            { autoCommit: false }
        );
        const result = await connection.execute(
            `INSERT INTO Episode (mediaID, episodeNumber, showID) VALUES (:mediaID, :episodeNumber, :showID)`,
            [mediaID, episodeNumber, showID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

// ----------------------------------------------------------
// CHATROOM + MESSAGE functions

async function fetchChatroomByStream(streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT chatRoomID, chatRules, createdDate, streamID FROM ChatRoom WHERE streamID=:streamID`,
            [streamID]
        );
        return result.rows.length > 0 ? result.rows[0] : null;
    }).catch(() => null);
}

async function insertChatroom(chatRoomID, chatRules, createdDate, streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO ChatRoom (chatRoomID, chatRules, createdDate, streamID) VALUES (:chatRoomID, :chatRules, TO_DATE(:createdDate, 'YYYY-MM-DD'), :streamID)`,
            [chatRoomID, chatRules, createdDate, streamID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function fetchMessagesByChatroom(chatRoomID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT m.time, m.contents, m.sender
             FROM Message m JOIN Posts p ON m.time = p.time AND m.sender = p.sender
             WHERE p.chatRoomID=:chatRoomID ORDER BY m.time`,
            [chatRoomID]
        );
        return result.rows;
    }).catch(() => []);
}

async function insertMessage(chatRoomID, time, contents, sender) {
    return await withOracleDB(async (connection) => {
        // Insert into Message first, then Posts
        await connection.execute(
            `INSERT INTO Message (time, contents, sender) VALUES (TO_TIMESTAMP(:time, 'YYYY-MM-DD HH24:MI:SS'), :contents, :sender)`,
            [time, contents, sender],
            { autoCommit: false }
        );
        const result = await connection.execute(
            `INSERT INTO Posts (chatRoomID, time, sender) VALUES (:chatRoomID, TO_TIMESTAMP(:time, 'YYYY-MM-DD HH24:MI:SS'), :sender)`,
            [chatRoomID, time, sender],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

// ----------------------------------------------------------
// SUBSCRIBE functions

async function fetchSubscriptionsByViewer(username) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT channelName FROM Subscribes WHERE username=:username`,
            [username]
        );
        return result.rows;
    }).catch(() => []);
}

async function insertSubscription(username, channelName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO Subscribes (username, channelName) VALUES (:username, :channelName)`,
            [username, channelName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteSubscription(username, channelName) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM Subscribes WHERE username=:username AND channelName=:channelName`,
            [username, channelName],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}


// ----------------------------------------------------------
// MODERATOR functions

async function fetchModeratorsByStream(streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT moderatorUsername FROM Moderates WHERE streamID=:streamID`,
            [streamID]
        );
        return result.rows;
    }).catch(() => []);
}

async function insertModerator(moderatorUsername, streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `INSERT INTO Moderates (moderatorUsername, streamID) VALUES (:moderatorUsername, :streamID)`,
            [moderatorUsername, streamID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}

async function deleteModerator(moderatorUsername, streamID) {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `DELETE FROM Moderates WHERE moderatorUsername=:moderatorUsername AND streamID=:streamID`,
            [moderatorUsername, streamID],
            { autoCommit: true }
        );
        return result.rowsAffected && result.rowsAffected > 0;
    }).catch(() => false);
}


// ----------------------------------------------------------
// GENRE functions

async function fetchAllGenres() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT genreName, genreSize, genreDescription FROM Genre`
        );
        return result.rows;
    }).catch(() => []);
}

// ----------------------------------------------------------
// EDIT BY CAELAN HERE
// THESE ARE QUERIES THAT SATISFY ALL REQUIREMENTS
// ----------------------------------------------------------
 
// This funtion cannot add new VOD when the mediaID has already exist
async function insertVODWithValidation(mediaID, name, uploadDate, duration, genreName, uploadStreamer) {
    return await withOracleDB(async (connection) => {
        await connection.execute(
            `INSERT INTO MediaNormalized (mediaID, name, uploadDate, duration)
             VALUES (:mid, :n, TO_DATE(:ud, 'YYYY-MM-DD'), :d)`,
            [mediaID, name, uploadDate, duration], { autoCommit: false }
        );
        await connection.execute(
            `INSERT INTO VODs (mediaID, genreName, uploadStreamer)
             VALUES (:mid, :g, :us)`,
            [mediaID, genreName, uploadStreamer], { autoCommit: true }
        );
        return { success: true };
    }).catch((err) => {
        // By searching, Oracle FK violation is 2291, PK violation is 1
        if (err.errorNum === 2291) 
            return { success: false, error: 'Foreign key value does not exist(check genre, streamer, or duration)' };
        if (err.errorNum === 1) 
            return { success: false, error: 'Media ID already exists' };
        return { success: false, error: err.message };
    });
}
 
 
// Q2: UPDATE (Livestream)
const LivestreamAttributes = ['streamName', 'viewCount', 'duration', 'genreName'];
 
async function updateLivestreamFlexiblely(streamID, updates) {
    return await withOracleDB(async (connection) => {
        const updateAttributes = [];
        const binds = { streamID };
        for (const attribute of LivestreamAttributes) {
            if (updates[attribute] !== undefined) {
                updateAttributes.push(`${attribute} = :${attribute}`);
                binds[attribute] = updates[attribute];
            }
        }
        if (updateAttributes.length === 0) return { success: false, error: 'No fields to update' };
        const updateAttributesInSQL = updateAttributes.join(', ');
        const sql = `UPDATE Livestream SET ${updateAttributesInSQL} WHERE streamID = :streamID`;
        const result = await connection.execute(sql, binds, { autoCommit: true });
        return result.rowsAffected > 0 ? { success: true } : { success: false, error: 'Stream does not exist' };
    }).catch((err) => ({ success: false, error: err.message }));
}
 
 
// Q3: DELETE (ViewerNormalized) Satisfied above
 
// Q4: SELECTION (Show) -- append the AND/OR and  and conditional from the input
const ShowAttributes = ['showID', 'showName', 'numberOfEpisodes', 'genreName'];
const ShowOPS = ['=', '>', '<', '>=', '<=', '!=', 'LIKE'];
 
async function selectShowsByCondition(conditions) { //condition = {attribute: ShowAttributes, operator: ShowOPS, value: num/varchar}
    return await withOracleDB(async (connection) => {
        if (!conditions || conditions.length === 0) 
            return (await connection.execute(`SELECT showID, showName, numberOfEpisodes, genreName FROM Show`)).rows;
        let where = '';
        let binds = {};
        for (let i = 0; i < conditions.length; i++) {
            const cond = conditions[i];
            if (!ShowAttributes.includes(cond.attribute)) 
                throw new Error('invalid attribute');
            if (!ShowOPS.includes(cond.operator)) 
                throw new Error('invalid operator');
            const b = `v${i}`;
            binds[b] = cond.value;
            if(i === 0){
                where += `${cond.attribute} ${cond.operator} :${b}`;
                continue;
            }
            where += ` ${cond.connector} ${cond.attribute} ${cond.operator} :${b}`;
        }
        return (await connection.execute(`SELECT showID, showName, numberOfEpisodes, genreName FROM Show WHERE ${where}`, binds)).rows;
    }).catch((err) => ({ success: false, error: err.message }));
}
 
 
// Q5: PROJECTION (Genre) 
const GenreAttributes = ['genreName', 'genreSize', 'genreDescription'];
 
async function projectGenre(selectedAttributes) {
    return await withOracleDB(async (connection) => {
        const atrs = selectedAttributes.filter(c => GenreAttributes.includes(c));
        if (atrs.length === 0) throw new Error('No valid columns');
        const sqlSection = atrs.join(', ');
        const result = await connection.execute(`SELECT ${sqlSection} FROM Genre`);
        return { columns: atrs, rows: result.rows };
    }).catch(() => ({ columns: [], rows: [] }));
}
 
 
// Q6: JOIN (Subscribes join ViewerNormalized)
async function joinSubscribersByChannel(channelName) {
    return await withOracleDB(async (connection) => {
        return (await connection.execute(
            `SELECT s.username, v.tierFee
             FROM Subscribes s JOIN ViewerNormalized v ON s.username = v.username
             WHERE s.channelName = :channelName`, { channelName }
        )).rows;
    }).catch(() => []);
}
 
 
// Q7: GROUP BY — get genres' average views
async function aggregateAvgViewsByGenre() {
    return await withOracleDB(async (connection) => {
        return (await connection.execute(
            `SELECT genreName, AVG(viewCount)
             FROM Livestream GROUP BY genreName`
        )).rows;
    }).catch(() => []);
}
 
 
// Q8: HAVING — get channels having less than 10 livestreams, which means it's a new channel
async function aggregateChannelsHavingMultipleStreams() {
    return await withOracleDB(async (connection) => {
        return (await connection.execute(
            `SELECT channelName, COUNT(*)
             FROM Livestream GROUP BY channelName HAVING COUNT(*) < 10`
        )).rows;
    }).catch(() => []);
}
 
 
// Q9: NESTED AGGREGATION — get the channel and the views which is historical highest
async function nestedAggregationTopChannels() {
    return await withOracleDB(async (connection) => {
        return (await connection.execute(
            `SELECT channelName, AVG(viewCount)
             FROM Livestream 
             GROUP BY channelName
             HAVING AVG(viewCount) >= ALL (
                 SELECT AVG(viewCount) FROM Livestream GROUP BY channelName
             )`
        )).rows;
    }).catch(() => []);
}
 
 
// Q10: DIVISION — find users who subscribes all channels
async function divisionViewersAllStreamers() {
    return await withOracleDB(async (connection) => {
        return (await connection.execute(
            `SELECT v.username FROM ViewerNormalized v
             WHERE NOT EXISTS (
                 SELECT l.channelName FROM LivestreamerNormalized l
                 WHERE NOT EXISTS (
                     SELECT s.channelName FROM Subscribes s
                     WHERE s.username = v.username AND s.channelName = l.channelName
                 )
             )`
        )).rows;
    }).catch(() => []);
}

<<<<<<< HEAD













































async function fetchAllTiers() {
    return await withOracleDB(async (connection) => {
        // Querying your specific table and column names
        const result = await connection.execute('SELECT tierFee, subscriptionTier FROM subTiers');
        return result.rows;
    }).catch((err) => {
        console.error("Error in fetchAllTiers:", err);
        return [];
    });
}






























=======
>>>>>>> 2ea9753bdc7cf5fb7bfd60a35cf937dc0b0ada0b
module.exports = {
    // I add the 10 required queries here:
    insertVODWithValidation,
    aggregateChannelsHavingMultipleStreams,
    divisionViewersAllStreamers,
    nestedAggregationTopChannels,
    selectShowsByCondition,
    projectGenre,
    updateLivestreamFlexiblely,
    joinSubscribersByChannel,
    aggregateAvgViewsByGenre,
    // ----------------------------------------------
    testOracleConnection,
    fetchDemotableFromDb,
    initiateDemotable, 
    insertDemotable, 
    updateNameDemotable, 
    countDemotable,
    // viewers
    registerViewer,
    loginViewer,
    fetchAllViewers,
    fetchViewerByUsername,
    updateViewer,
    deleteViewer,
    // livestreamers
    fetchAllLivestreamers,
    fetchLivestreamerByChannel,
    insertLivestreamer,
    updateLivestreamer,
    deleteLivestreamer,
    // livestreams
    fetchAllLivestreams,
    fetchLivestreamById,
    fetchStreamsByChannel,
    insertLivestream,
    updateLivestream,
    deleteLivestream,
    // vods
    fetchAllVODs,
    fetchVODById,
    fetchVODsByChannel,
    insertVOD,
    deleteVOD,
    // movies
    fetchAllMovies,
    fetchMovieById,
    insertMovie,
    deleteMovie,
    // shows + episodes
    fetchAllShows,
    fetchShowById,
    fetchEpisodesByShow,
    insertShow,
    insertEpisode,
    // chatrooms + messages
    fetchChatroomByStream,
    insertChatroom,
    fetchMessagesByChatroom,
    insertMessage,
    // subscriptions
    fetchSubscriptionsByViewer,
    insertSubscription,
    deleteSubscription,
    // moderators
    fetchModeratorsByStream,
    insertModerator,
    deleteModerator,
    // genres
<<<<<<< HEAD
    fetchAllGenres,














    fetchAllTiers
=======
    fetchAllGenres
>>>>>>> 2ea9753bdc7cf5fb7bfd60a35cf937dc0b0ada0b
}