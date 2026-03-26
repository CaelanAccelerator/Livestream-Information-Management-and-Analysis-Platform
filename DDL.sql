<<<<<<< HEAD
-- DROP TABLES (reverse dependency order so no FK violations)
DROP TABLE Subscribes CASCADE CONSTRAINTS;
DROP TABLE Moderates CASCADE CONSTRAINTS;
DROP TABLE Posts CASCADE CONSTRAINTS;
DROP TABLE Message CASCADE CONSTRAINTS;
DROP TABLE ChatRoom CASCADE CONSTRAINTS;
DROP TABLE Livestream CASCADE CONSTRAINTS;
DROP TABLE Episode CASCADE CONSTRAINTS;
DROP TABLE Movie CASCADE CONSTRAINTS;
DROP TABLE VODs CASCADE CONSTRAINTS;
DROP TABLE Show CASCADE CONSTRAINTS;
DROP TABLE Genre CASCADE CONSTRAINTS;
DROP TABLE MediaNormalized CASCADE CONSTRAINTS;
DROP TABLE Moderator CASCADE CONSTRAINTS;
DROP TABLE LivestreamerNormalized CASCADE CONSTRAINTS;
DROP TABLE ViewerNormalized CASCADE CONSTRAINTS;
DROP TABLE durationCategories CASCADE CONSTRAINTS;
DROP TABLE StreamerTiers CASCADE CONSTRAINTS;
DROP TABLE subTiers CASCADE CONSTRAINTS;
 
 
CREATE TABLE subTiers
(
    tierFee          NUMBER(10, 2) PRIMARY KEY,
    subscriptionTier NUMBER NOT NULL
);
 
 
 
 
 
 
CREATE TABLE StreamerTiers
(
    subCount NUMBER PRIMARY KEY,
    tier     NUMBER NOT NULL
);
 
 
 
 
 
 
CREATE TABLE durationCategories
(
    duration         NUMBER PRIMARY KEY,
    durationCategory VARCHAR2(50) NOT NULL
);
 
 
 
 
 
 
CREATE TABLE ViewerNormalized
(
    username VARCHAR2(50) PRIMARY KEY,
    tierFee  NUMBER(10, 2) NOT NULL,
    password VARCHAR2(32)  NOT NULL,
    FOREIGN KEY (tierFee) REFERENCES subTiers (tierFee)
    -- SubTiers is like a look-up table, we cannot delete the subTier entity if there are still Viewers referencing it.
);
 
 
 
 
 
 
CREATE TABLE Moderator
(
    username VARCHAR2(50) PRIMARY KEY,
    FOREIGN KEY (username) REFERENCES ViewerNormalized (username) ON DELETE CASCADE
    --Moderator is a sub-entity of viewer, so once the viewer is deleted, it should be deleted too
    --ON UPDATE CASCADE also make sense here if we make username changeable, but Oracle doesn't support it,
    --so we just assume username cannot be changed as some apps does
);
 
 
 
 
 
 
CREATE TABLE LivestreamerNormalized
(
    channelName VARCHAR2(50) PRIMARY KEY,
    subCount    NUMBER,
    timezone    VARCHAR2(50),
    FOREIGN KEY (subCount) REFERENCES StreamerTiers (subCount)
    -- Similar to the reason of "FOREIGN KEY (tierFee) REFERENCES subTiers (tierFee)" in ViewerNormalized
);
 
 
 
 
CREATE TABLE MediaNormalized
(
    mediaID    NUMBER PRIMARY KEY,
    name       VARCHAR2(50),
    uploadDate DATE,
    duration   NUMBER NOT NULL,
    FOREIGN KEY (duration) REFERENCES durationCategories (duration)
    -- Similar to the reason of "FOREIGN KEY (tierFee) REFERENCES subTiers (tierFee)" in ViewerNormalized
);
 
 
 
 
 
 
CREATE TABLE Genre
(
    genreName        VARCHAR2(50) PRIMARY KEY,
    genreSize        NUMBER,
    genreDescription VARCHAR2(500)
);
 
 
 
 
 
 
CREATE TABLE Show
(
    showID           NUMBER PRIMARY KEY,
    showName         VARCHAR2(50),
    numberOfEpisodes NUMBER,
    genreName        VARCHAR2(50) NOT NULL,
    FOREIGN KEY (genreName) REFERENCES Genre (genreName)
    -- We cannot delete a genre if there are still Shows belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
);
 
 
 
 
CREATE TABLE VODs
(
    mediaID        NUMBER PRIMARY KEY,
    genreName      VARCHAR2(50) NOT NULL,
    uploadStreamer VARCHAR2(50) NOT NULL,
    FOREIGN KEY (mediaID) REFERENCES MediaNormalized (mediaID) ON DELETE CASCADE,
    -- VODs is a sub entity of Media, and Media must exist first, so once the related Media is deleted, VODs should also be deleted
    FOREIGN KEY (genreName) REFERENCES Genre (genreName),
    -- We cannot delete a genre if there are still VODs belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
    FOREIGN KEY (uploadStreamer) REFERENCES LivestreamerNormalized (channelName) ON DELETE CASCADE
    -- If the uploader is deleted or banned, the related VODs should also be deleted just like streaming platforms like TikTok, Twitch
);
 
 
 
 
 
 
CREATE TABLE Movie
(
    mediaID   NUMBER PRIMARY KEY,
    genreName VARCHAR2(50) NOT NULL,
    FOREIGN KEY (mediaID) REFERENCES MediaNormalized (mediaID) ON DELETE CASCADE,
    -- Movie is a sub entity of Media, and Media must exist first, so once the related Media is deleted, Movie should also be deleted
    FOREIGN KEY (genreName) REFERENCES Genre (genreName)
    -- We cannot delete a genre if there are still Movies belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
);
 
 
 
 
 
 
CREATE TABLE Episode
(
    mediaID       NUMBER PRIMARY KEY,
    episodeNumber NUMBER NOT NULL,
    showID        NUMBER NOT NULL,
    UNIQUE (episodeNumber, showID),
    FOREIGN KEY (mediaID) REFERENCES MediaNormalized (mediaID) ON DELETE CASCADE,
    -- Episode is a sub entity of Media, and Media must exist first, so once the related Media is deleted, Episode should also be deleted
    FOREIGN KEY (showID) REFERENCES Show (showID) ON DELETE CASCADE
    -- if the Show doesn't exist, Episode cannot exist independently
);
 
 
 
 
 
 
CREATE TABLE Livestream
(
    streamID    NUMBER PRIMARY KEY,
    streamName  VARCHAR2(50) NOT NULL,
    channelName VARCHAR2(50) NOT NULL,
    viewCount   NUMBER       NOT NULL,
    duration    NUMBER       NOT NULL, -- we don't decide to categorify Livestream using duration here, it's just for Media
    genreName   VARCHAR2(50) NOT NULL,
    FOREIGN KEY (channelName) REFERENCES LivestreamerNormalized (channelName) ON DELETE CASCADE,
    -- Livestream is a weak entity of Livestreamer, so it should be deleted once the Livestreamer is deleted
    -- ChannelName generally is provided officially so shouldn't be ON UPDATE CASCADE
    FOREIGN KEY (genreName) REFERENCES Genre (genreName)
    -- We cannot delete a genre if there are still Livestreams belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
);
 
 
 
 
 
 
CREATE TABLE ChatRoom
(
    chatRoomID  NUMBER PRIMARY KEY,
    chatRules   VARCHAR2(500),
    createdDate DATE   NOT NULL,
    streamID    NUMBER NOT NULL UNIQUE,
    FOREIGN KEY (streamID) REFERENCES Livestream (streamID) ON DELETE CASCADE
    -- Every Chatroom belongs to a Livestream, so if the stream doesn't exist, the Chatroom cannot exist
);
 
 
 
 
 
 
CREATE TABLE Message
(
    time     TIMESTAMP      NOT NULL,
    contents VARCHAR2(1000) NOT NULL,
    sender   VARCHAR2(50)   NOT NULL,
    PRIMARY KEY (time, sender),
    FOREIGN KEY (sender) REFERENCES ViewerNormalized (username) ON DELETE CASCADE
    -- A Message is sent by some viewer, so if the viewer doesn't exist, the message cannot exist
    --ON UPDATE CASCADE also make sense here if we make username changeable, but Oracle doesn't support it,
    --so we just assume username cannot be changed as some apps does
);
 
 
 
 
 
 
CREATE TABLE Posts
(
    chatRoomID NUMBER,
    time       TIMESTAMP,
    sender     VARCHAR2(50),
    PRIMARY KEY (chatRoomID, time, sender),
    FOREIGN KEY (chatRoomID) REFERENCES ChatRoom (chatRoomID) ON DELETE CASCADE,
    -- A Message is sent in the ChatRoom, and since a Chatroom should be deleted if a Livestream is deleted,
    -- the related Posts relation should also be deleted
    FOREIGN KEY (time, sender) REFERENCES Message (time, sender) ON DELETE CASCADE
    -- Posts relation cannot exist when a Message does not exist
    -- ON UPDATE CASCADE also make sense here if we make username changeable(sender is the username),
    -- but Oracle doesn't support it, so we just assume username cannot be changed as some apps does
);
 
 
 
 
 
 
CREATE TABLE Moderates
(
    moderatorUsername VARCHAR2(50),
    streamID          NUMBER,
    PRIMARY KEY (moderatorUsername, streamID),
    FOREIGN KEY (moderatorUsername) REFERENCES Moderator (username) ON DELETE CASCADE,
    -- Once the Moderator doesn't exist, the relation of Moderate cannot exist
    -- ON UPDATE CASCADE also make sense here if we make username changeable(moderatorUsername is a username),
    -- but Oracle doesn't support it, so we just assume username cannot be changed as some apps does
    FOREIGN KEY (streamID) REFERENCES Livestream (streamID) ON DELETE CASCADE
    -- Once the Livestream doesn't exist, the relation of Moderate cannot exist
);
 
 
 
 
 
 
CREATE TABLE Subscribes
(
    username    VARCHAR2(50),
    channelName VARCHAR2(50),
    PRIMARY KEY (username, channelName),
    FOREIGN KEY (username) REFERENCES ViewerNormalized (username) ON DELETE CASCADE,
    -- Once the Viewer doesn't exist, the relation of Subscribes cannot exist
    -- ON UPDATE CASCADE also make sense here if we make username changeable,
    -- but Oracle doesn't support it, so we just assume username cannot be changed as some apps does
    FOREIGN KEY (channelName) REFERENCES LivestreamerNormalized (channelName) ON DELETE CASCADE
    --once the Livestreamer doesn't exist, the relation of Subscribes cannot exist
    -- ChannelName generally is provided officially so shouldn't be ON UPDATE CASCADE
);
 
 
-- INSERTS:
INSERT INTO subTiers VALUES (1.99, 1);
INSERT INTO subTiers VALUES (2.99, 2);
INSERT INTO subTiers VALUES (3.99, 3);
INSERT INTO subTiers VALUES (4.99, 4);
INSERT INTO subTiers VALUES (5.99, 5);
 
INSERT INTO StreamerTiers VALUES (100, 1);
INSERT INTO StreamerTiers VALUES (200, 2);
INSERT INTO StreamerTiers VALUES (300, 3);
INSERT INTO StreamerTiers VALUES (400, 4);
INSERT INTO StreamerTiers VALUES (500, 5);
 
INSERT INTO durationCategories VALUES (10, 'testdurationCategories1');
INSERT INTO durationCategories VALUES (20, 'testdurationCategories2');
INSERT INTO durationCategories VALUES (30, 'testdurationCategories3');
INSERT INTO durationCategories VALUES (40, 'testdurationCategories4');
INSERT INTO durationCategories VALUES (50, 'testdurationCategories5');
 
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized1', 1.99, 'testViewerNormalized1');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized2', 2.99, 'testViewerNormalized2');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized3', 3.99, 'testViewerNormalized3');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized4', 4.99, 'testViewerNormalized4');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized5', 5.99, 'testViewerNormalized5');
 
INSERT INTO Moderator VALUES ('testViewerNormalized1');
INSERT INTO Moderator VALUES ('testViewerNormalized2');
INSERT INTO Moderator VALUES ('testViewerNormalized3');
INSERT INTO Moderator VALUES ('testViewerNormalized4');
INSERT INTO Moderator VALUES ('testViewerNormalized5');
 
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized1', 100, 'testLivestreamerNormalized1');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized2', 200, 'testLivestreamerNormalized2');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized3', 300, 'testLivestreamerNormalized3');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized4', 400, 'testLivestreamerNormalized4');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized5', 500, 'testLivestreamerNormalized5');
 
INSERT INTO Genre VALUES ('testGenre1', 10, 'testGenre1');
INSERT INTO Genre VALUES ('testGenre2', 20, 'testGenre2');
INSERT INTO Genre VALUES ('testGenre3', 30, 'testGenre3');
INSERT INTO Genre VALUES ('testGenre4', 40, 'testGenre4');
INSERT INTO Genre VALUES ('testGenre5', 50, 'testGenre5');
 
INSERT INTO Show VALUES (1, 'testShow1', 10, 'testGenre1');
INSERT INTO Show VALUES (2, 'testShow2', 20, 'testGenre2');
INSERT INTO Show VALUES (3, 'testShow3', 30, 'testGenre3');
INSERT INTO Show VALUES (4, 'testShow4', 40, 'testGenre4');
INSERT INTO Show VALUES (5, 'testShow5', 50, 'testGenre5');
 
INSERT INTO MediaNormalized VALUES (1, 'testMediaNormalized1', DATE '2024-01-01', 10);
INSERT INTO MediaNormalized VALUES (2, 'testMediaNormalized2', DATE '2024-01-02', 20);
INSERT INTO MediaNormalized VALUES (3, 'testMediaNormalized3', DATE '2024-01-03', 30);
INSERT INTO MediaNormalized VALUES (4, 'testMediaNormalized4', DATE '2024-01-04', 40);
INSERT INTO MediaNormalized VALUES (5, 'testMediaNormalized5', DATE '2024-01-05', 50);
INSERT INTO MediaNormalized VALUES (6, 'testMediaNormalized6', DATE '2024-01-01', 10);
INSERT INTO MediaNormalized VALUES (7, 'testMediaNormalized7', DATE '2024-01-02', 20);
INSERT INTO MediaNormalized VALUES (8, 'testMediaNormalized8', DATE '2024-01-03', 30);
INSERT INTO MediaNormalized VALUES (9, 'testMediaNormalized9', DATE '2024-01-04', 40);
INSERT INTO MediaNormalized VALUES (10, 'testMediaNormalized10', DATE '2024-01-05', 50);
INSERT INTO MediaNormalized VALUES (11, 'testMediaNormalized11', DATE '2024-01-01', 10);
INSERT INTO MediaNormalized VALUES (12, 'testMediaNormalized12', DATE '2024-01-02', 20);
INSERT INTO MediaNormalized VALUES (13, 'testMediaNormalized13', DATE '2024-01-03', 30);
INSERT INTO MediaNormalized VALUES (14, 'testMediaNormalized14', DATE '2024-01-04', 40);
INSERT INTO MediaNormalized VALUES (15, 'testMediaNormalized15', DATE '2024-01-05', 50);
 
INSERT INTO VODs VALUES (1, 'testGenre1', 'testLivestreamerNormalized1');
INSERT INTO VODs VALUES (2, 'testGenre2', 'testLivestreamerNormalized2');
INSERT INTO VODs VALUES (3, 'testGenre3', 'testLivestreamerNormalized3');
INSERT INTO VODs VALUES (4, 'testGenre4', 'testLivestreamerNormalized4');
INSERT INTO VODs VALUES (5, 'testGenre5', 'testLivestreamerNormalized5');
 
INSERT INTO Movie VALUES (6, 'testGenre1');
INSERT INTO Movie VALUES (7, 'testGenre2');
INSERT INTO Movie VALUES (8, 'testGenre3');
INSERT INTO Movie VALUES (9, 'testGenre4');
INSERT INTO Movie VALUES (10, 'testGenre5');
 
INSERT INTO Episode VALUES (11, 1, 1);
INSERT INTO Episode VALUES (12, 2, 2);
INSERT INTO Episode VALUES (13, 3, 3);
INSERT INTO Episode VALUES (14, 4, 4);
INSERT INTO Episode VALUES (15, 5, 5);
 
INSERT INTO Livestream VALUES (1, 'testLivestream1', 'testLivestreamerNormalized1', 100, 10, 'testGenre1');
INSERT INTO Livestream VALUES (2, 'testLivestream2', 'testLivestreamerNormalized2', 200, 20, 'testGenre2');
INSERT INTO Livestream VALUES (3, 'testLivestream3', 'testLivestreamerNormalized3', 300, 30, 'testGenre3');
INSERT INTO Livestream VALUES (4, 'testLivestream4', 'testLivestreamerNormalized4', 400, 40, 'testGenre4');
INSERT INTO Livestream VALUES (5, 'testLivestream5', 'testLivestreamerNormalized5', 500, 50, 'testGenre5');
 
INSERT INTO ChatRoom VALUES (1, 'testChatRoom1', DATE '2024-01-01', 1);
INSERT INTO ChatRoom VALUES (2, 'testChatRoom2', DATE '2024-01-02', 2);
INSERT INTO ChatRoom VALUES (3, 'testChatRoom3', DATE '2024-01-03', 3);
INSERT INTO ChatRoom VALUES (4, 'testChatRoom4', DATE '2024-01-04', 4);
INSERT INTO ChatRoom VALUES (5, 'testChatRoom5', DATE '2024-01-05', 5);
 
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:00:00', 'testMessage1', 'testViewerNormalized1');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:01:00', 'testMessage2', 'testViewerNormalized2');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:02:00', 'testMessage3', 'testViewerNormalized3');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:03:00', 'testMessage4', 'testViewerNormalized4');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:04:00', 'testMessage5', 'testViewerNormalized5');
 
INSERT INTO Posts VALUES (1, TIMESTAMP '2024-01-01 10:00:00', 'testViewerNormalized1');
INSERT INTO Posts VALUES (2, TIMESTAMP '2024-01-01 10:01:00', 'testViewerNormalized2');
INSERT INTO Posts VALUES (3, TIMESTAMP '2024-01-01 10:02:00', 'testViewerNormalized3');
INSERT INTO Posts VALUES (4, TIMESTAMP '2024-01-01 10:03:00', 'testViewerNormalized4');
INSERT INTO Posts VALUES (5, TIMESTAMP '2024-01-01 10:04:00', 'testViewerNormalized5');
 
INSERT INTO Moderates VALUES ('testViewerNormalized1', 1);
INSERT INTO Moderates VALUES ('testViewerNormalized2', 2);
INSERT INTO Moderates VALUES ('testViewerNormalized3', 3);
INSERT INTO Moderates VALUES ('testViewerNormalized4', 4);
INSERT INTO Moderates VALUES ('testViewerNormalized5', 5);
 
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized1');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized2');
INSERT INTO Subscribes VALUES ('testViewerNormalized3', 'testLivestreamerNormalized3');
INSERT INTO Subscribes VALUES ('testViewerNormalized4', 'testLivestreamerNormalized4');
INSERT INTO Subscribes VALUES ('testViewerNormalized5', 'testLivestreamerNormalized5');
 
-- add to demostrate the Q7 better
INSERT INTO Livestream VALUES (6,  'testLivestream6',  'testLivestreamerNormalized1', 150,  25, 'testGenre2');
INSERT INTO Livestream VALUES (7,  'testLivestream7',  'testLivestreamerNormalized1', 250,  40, 'testGenre1');
INSERT INTO Livestream VALUES (8,  'testLivestream8',  'testLivestreamerNormalized1',  50,  15, 'testGenre3');
INSERT INTO Livestream VALUES (9,  'testLivestream9',  'testLivestreamerNormalized2', 350,  35, 'testGenre1');
INSERT INTO Livestream VALUES (10, 'testLivestream10', 'testLivestreamerNormalized2', 180,  20, 'testGenre2');
INSERT INTO Livestream VALUES (11, 'testLivestream11', 'testLivestreamerNormalized3', 420,  45, 'testGenre3');
INSERT INTO Livestream VALUES (12, 'testLivestream12', 'testLivestreamerNormalized3',  80,  10, 'testGenre1');
INSERT INTO Livestream VALUES (13, 'testLivestream13', 'testLivestreamerNormalized3', 600,  60, 'testGenre5');
INSERT INTO Livestream VALUES (14, 'testLivestream14', 'testLivestreamerNormalized3',  90,  30, 'testGenre2');
INSERT INTO Livestream VALUES (15, 'testLivestream15', 'testLivestreamerNormalized4', 500,  55, 'testGenre4');
INSERT INTO Livestream VALUES (16, 'testLivestream16', 'testLivestreamerNormalized5', 700,  50, 'testGenre5');
INSERT INTO Livestream VALUES (17, 'testLivestream17', 'testLivestreamerNormalized5', 120,  30, 'testGenre1');
INSERT INTO Livestream VALUES (18, 'testLivestream18', 'testLivestreamerNormalized5', 800,  40, 'testGenre3');
INSERT INTO Livestream VALUES (19, 'testLivestream19', 'testLivestreamerNormalized5', 950,  35, 'testGenre2');
INSERT INTO Livestream VALUES (20, 'testLivestream20', 'testLivestreamerNormalized5', 300,  25, 'testGenre4');
 
--add to show division
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized2');
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized3');
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized4');
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized5');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized1');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized3');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized4');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized5');
INSERT INTO Subscribes VALUES ('testViewerNormalized3', 'testLivestreamerNormalized1');
INSERT INTO Subscribes VALUES ('testViewerNormalized3', 'testLivestreamerNormalized2');
 
=======
-- DROP TABLES (reverse dependency order so no FK violations)
DROP TABLE Subscribes CASCADE CONSTRAINTS;
DROP TABLE Moderates CASCADE CONSTRAINTS;
DROP TABLE Posts CASCADE CONSTRAINTS;
DROP TABLE Message CASCADE CONSTRAINTS;
DROP TABLE ChatRoom CASCADE CONSTRAINTS;
DROP TABLE Livestream CASCADE CONSTRAINTS;
DROP TABLE Episode CASCADE CONSTRAINTS;
DROP TABLE Movie CASCADE CONSTRAINTS;
DROP TABLE VODs CASCADE CONSTRAINTS;
DROP TABLE Show CASCADE CONSTRAINTS;
DROP TABLE Genre CASCADE CONSTRAINTS;
DROP TABLE MediaNormalized CASCADE CONSTRAINTS;
DROP TABLE Moderator CASCADE CONSTRAINTS;
DROP TABLE LivestreamerNormalized CASCADE CONSTRAINTS;
DROP TABLE ViewerNormalized CASCADE CONSTRAINTS;
DROP TABLE durationCategories CASCADE CONSTRAINTS;
DROP TABLE StreamerTiers CASCADE CONSTRAINTS;
DROP TABLE subTiers CASCADE CONSTRAINTS;
 
 
CREATE TABLE subTiers
(
    tierFee          NUMBER(10, 2) PRIMARY KEY,
    subscriptionTier NUMBER NOT NULL
);
 
 
 
 
 
 
CREATE TABLE StreamerTiers
(
    subCount NUMBER PRIMARY KEY,
    tier     NUMBER NOT NULL
);
 
 
 
 
 
 
CREATE TABLE durationCategories
(
    duration         NUMBER PRIMARY KEY,
    durationCategory VARCHAR2(50) NOT NULL
);
 
 
 
 
 
 
CREATE TABLE ViewerNormalized
(
    username VARCHAR2(50) PRIMARY KEY,
    tierFee  NUMBER(10, 2) NOT NULL,
    password VARCHAR2(32)  NOT NULL,
    FOREIGN KEY (tierFee) REFERENCES subTiers (tierFee)
    -- SubTiers is like a look-up table, we cannot delete the subTier entity if there are still Viewers referencing it.
);
 
 
 
 
 
 
CREATE TABLE Moderator
(
    username VARCHAR2(50) PRIMARY KEY,
    FOREIGN KEY (username) REFERENCES ViewerNormalized (username) ON DELETE CASCADE
    --Moderator is a sub-entity of viewer, so once the viewer is deleted, it should be deleted too
    --ON UPDATE CASCADE also make sense here if we make username changeable, but Oracle doesn't support it,
    --so we just assume username cannot be changed as some apps does
);
 
 
 
 
 
 
CREATE TABLE LivestreamerNormalized
(
    channelName VARCHAR2(50) PRIMARY KEY,
    subCount    NUMBER,
    timezone    VARCHAR2(50),
    FOREIGN KEY (subCount) REFERENCES StreamerTiers (subCount)
    -- Similar to the reason of "FOREIGN KEY (tierFee) REFERENCES subTiers (tierFee)" in ViewerNormalized
);
 
 
 
 
CREATE TABLE MediaNormalized
(
    mediaID    NUMBER PRIMARY KEY,
    name       VARCHAR2(50),
    uploadDate DATE,
    duration   NUMBER NOT NULL,
    FOREIGN KEY (duration) REFERENCES durationCategories (duration)
    -- Similar to the reason of "FOREIGN KEY (tierFee) REFERENCES subTiers (tierFee)" in ViewerNormalized
);
 
 
 
 
 
 
CREATE TABLE Genre
(
    genreName        VARCHAR2(50) PRIMARY KEY,
    genreSize        NUMBER,
    genreDescription VARCHAR2(500)
);
 
 
 
 
 
 
CREATE TABLE Show
(
    showID           NUMBER PRIMARY KEY,
    showName         VARCHAR2(50),
    numberOfEpisodes NUMBER,
    genreName        VARCHAR2(50) NOT NULL,
    FOREIGN KEY (genreName) REFERENCES Genre (genreName)
    -- We cannot delete a genre if there are still Shows belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
);
 
 
 
 
CREATE TABLE VODs
(
    mediaID        NUMBER PRIMARY KEY,
    genreName      VARCHAR2(50) NOT NULL,
    uploadStreamer VARCHAR2(50) NOT NULL,
    FOREIGN KEY (mediaID) REFERENCES MediaNormalized (mediaID) ON DELETE CASCADE,
    -- VODs is a sub entity of Media, and Media must exist first, so once the related Media is deleted, VODs should also be deleted
    FOREIGN KEY (genreName) REFERENCES Genre (genreName),
    -- We cannot delete a genre if there are still VODs belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
    FOREIGN KEY (uploadStreamer) REFERENCES LivestreamerNormalized (channelName) ON DELETE CASCADE
    -- If the uploader is deleted or banned, the related VODs should also be deleted just like streaming platforms like TikTok, Twitch
);
 
 
 
 
 
 
CREATE TABLE Movie
(
    mediaID   NUMBER PRIMARY KEY,
    genreName VARCHAR2(50) NOT NULL,
    FOREIGN KEY (mediaID) REFERENCES MediaNormalized (mediaID) ON DELETE CASCADE,
    -- Movie is a sub entity of Media, and Media must exist first, so once the related Media is deleted, Movie should also be deleted
    FOREIGN KEY (genreName) REFERENCES Genre (genreName)
    -- We cannot delete a genre if there are still Movies belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
);
 
 
 
 
 
 
CREATE TABLE Episode
(
    mediaID       NUMBER PRIMARY KEY,
    episodeNumber NUMBER NOT NULL,
    showID        NUMBER NOT NULL,
    UNIQUE (episodeNumber, showID),
    FOREIGN KEY (mediaID) REFERENCES MediaNormalized (mediaID) ON DELETE CASCADE,
    -- Episode is a sub entity of Media, and Media must exist first, so once the related Media is deleted, Episode should also be deleted
    FOREIGN KEY (showID) REFERENCES Show (showID) ON DELETE CASCADE
    -- if the Show doesn't exist, Episode cannot exist independently
);
 
 
 
 
 
 
CREATE TABLE Livestream
(
    streamID    NUMBER PRIMARY KEY,
    streamName  VARCHAR2(50) NOT NULL,
    channelName VARCHAR2(50) NOT NULL,
    viewCount   NUMBER       NOT NULL,
    duration    NUMBER       NOT NULL, -- we don't decide to categorify Livestream using duration here, it's just for Media
    genreName   VARCHAR2(50) NOT NULL,
    FOREIGN KEY (channelName) REFERENCES LivestreamerNormalized (channelName) ON DELETE CASCADE,
    -- Livestream is a weak entity of Livestreamer, so it should be deleted once the Livestreamer is deleted
    -- ChannelName generally is provided officially so shouldn't be ON UPDATE CASCADE
    FOREIGN KEY (genreName) REFERENCES Genre (genreName)
    -- We cannot delete a genre if there are still Livestreams belonging to this genre
    -- ON UPDATE CASCADE also make sense here if we want to rename a genre(not a big change), but Oracle doesn't support
);
 
 
 
 
 
 
CREATE TABLE ChatRoom
(
    chatRoomID  NUMBER PRIMARY KEY,
    chatRules   VARCHAR2(500),
    createdDate DATE   NOT NULL,
    streamID    NUMBER NOT NULL UNIQUE,
    FOREIGN KEY (streamID) REFERENCES Livestream (streamID) ON DELETE CASCADE
    -- Every Chatroom belongs to a Livestream, so if the stream doesn't exist, the Chatroom cannot exist
);
 
 
 
 
 
 
CREATE TABLE Message
(
    time     TIMESTAMP      NOT NULL,
    contents VARCHAR2(1000) NOT NULL,
    sender   VARCHAR2(50)   NOT NULL,
    PRIMARY KEY (time, sender),
    FOREIGN KEY (sender) REFERENCES ViewerNormalized (username) ON DELETE CASCADE
    -- A Message is sent by some viewer, so if the viewer doesn't exist, the message cannot exist
    --ON UPDATE CASCADE also make sense here if we make username changeable, but Oracle doesn't support it,
    --so we just assume username cannot be changed as some apps does
);
 
 
 
 
 
 
CREATE TABLE Posts
(
    chatRoomID NUMBER,
    time       TIMESTAMP,
    sender     VARCHAR2(50),
    PRIMARY KEY (chatRoomID, time, sender),
    FOREIGN KEY (chatRoomID) REFERENCES ChatRoom (chatRoomID) ON DELETE CASCADE,
    -- A Message is sent in the ChatRoom, and since a Chatroom should be deleted if a Livestream is deleted,
    -- the related Posts relation should also be deleted
    FOREIGN KEY (time, sender) REFERENCES Message (time, sender) ON DELETE CASCADE
    -- Posts relation cannot exist when a Message does not exist
    -- ON UPDATE CASCADE also make sense here if we make username changeable(sender is the username),
    -- but Oracle doesn't support it, so we just assume username cannot be changed as some apps does
);
 
 
 
 
 
 
CREATE TABLE Moderates
(
    moderatorUsername VARCHAR2(50),
    streamID          NUMBER,
    PRIMARY KEY (moderatorUsername, streamID),
    FOREIGN KEY (moderatorUsername) REFERENCES Moderator (username) ON DELETE CASCADE,
    -- Once the Moderator doesn't exist, the relation of Moderate cannot exist
    -- ON UPDATE CASCADE also make sense here if we make username changeable(moderatorUsername is a username),
    -- but Oracle doesn't support it, so we just assume username cannot be changed as some apps does
    FOREIGN KEY (streamID) REFERENCES Livestream (streamID) ON DELETE CASCADE
    -- Once the Livestream doesn't exist, the relation of Moderate cannot exist
);
 
 
 
 
 
 
CREATE TABLE Subscribes
(
    username    VARCHAR2(50),
    channelName VARCHAR2(50),
    PRIMARY KEY (username, channelName),
    FOREIGN KEY (username) REFERENCES ViewerNormalized (username) ON DELETE CASCADE,
    -- Once the Viewer doesn't exist, the relation of Subscribes cannot exist
    -- ON UPDATE CASCADE also make sense here if we make username changeable,
    -- but Oracle doesn't support it, so we just assume username cannot be changed as some apps does
    FOREIGN KEY (channelName) REFERENCES LivestreamerNormalized (channelName) ON DELETE CASCADE
    --once the Livestreamer doesn't exist, the relation of Subscribes cannot exist
    -- ChannelName generally is provided officially so shouldn't be ON UPDATE CASCADE
);
 
 
-- INSERTS:
INSERT INTO subTiers VALUES (1.99, 1);
INSERT INTO subTiers VALUES (2.99, 2);
INSERT INTO subTiers VALUES (3.99, 3);
INSERT INTO subTiers VALUES (4.99, 4);
INSERT INTO subTiers VALUES (5.99, 5);
 
INSERT INTO StreamerTiers VALUES (100, 1);
INSERT INTO StreamerTiers VALUES (200, 2);
INSERT INTO StreamerTiers VALUES (300, 3);
INSERT INTO StreamerTiers VALUES (400, 4);
INSERT INTO StreamerTiers VALUES (500, 5);
 
INSERT INTO durationCategories VALUES (10, 'testdurationCategories1');
INSERT INTO durationCategories VALUES (20, 'testdurationCategories2');
INSERT INTO durationCategories VALUES (30, 'testdurationCategories3');
INSERT INTO durationCategories VALUES (40, 'testdurationCategories4');
INSERT INTO durationCategories VALUES (50, 'testdurationCategories5');
 
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized1', 1.99, 'testViewerNormalized1');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized2', 2.99, 'testViewerNormalized2');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized3', 3.99, 'testViewerNormalized3');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized4', 4.99, 'testViewerNormalized4');
INSERT INTO ViewerNormalized VALUES ('testViewerNormalized5', 5.99, 'testViewerNormalized5');
 
INSERT INTO Moderator VALUES ('testViewerNormalized1');
INSERT INTO Moderator VALUES ('testViewerNormalized2');
INSERT INTO Moderator VALUES ('testViewerNormalized3');
INSERT INTO Moderator VALUES ('testViewerNormalized4');
INSERT INTO Moderator VALUES ('testViewerNormalized5');
 
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized1', 100, 'testLivestreamerNormalized1');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized2', 200, 'testLivestreamerNormalized2');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized3', 300, 'testLivestreamerNormalized3');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized4', 400, 'testLivestreamerNormalized4');
INSERT INTO LivestreamerNormalized VALUES ('testLivestreamerNormalized5', 500, 'testLivestreamerNormalized5');
 
INSERT INTO Genre VALUES ('testGenre1', 10, 'testGenre1');
INSERT INTO Genre VALUES ('testGenre2', 20, 'testGenre2');
INSERT INTO Genre VALUES ('testGenre3', 30, 'testGenre3');
INSERT INTO Genre VALUES ('testGenre4', 40, 'testGenre4');
INSERT INTO Genre VALUES ('testGenre5', 50, 'testGenre5');
 
INSERT INTO Show VALUES (1, 'testShow1', 10, 'testGenre1');
INSERT INTO Show VALUES (2, 'testShow2', 20, 'testGenre2');
INSERT INTO Show VALUES (3, 'testShow3', 30, 'testGenre3');
INSERT INTO Show VALUES (4, 'testShow4', 40, 'testGenre4');
INSERT INTO Show VALUES (5, 'testShow5', 50, 'testGenre5');
 
INSERT INTO MediaNormalized VALUES (1, 'testMediaNormalized1', DATE '2024-01-01', 10);
INSERT INTO MediaNormalized VALUES (2, 'testMediaNormalized2', DATE '2024-01-02', 20);
INSERT INTO MediaNormalized VALUES (3, 'testMediaNormalized3', DATE '2024-01-03', 30);
INSERT INTO MediaNormalized VALUES (4, 'testMediaNormalized4', DATE '2024-01-04', 40);
INSERT INTO MediaNormalized VALUES (5, 'testMediaNormalized5', DATE '2024-01-05', 50);
INSERT INTO MediaNormalized VALUES (6, 'testMediaNormalized6', DATE '2024-01-01', 10);
INSERT INTO MediaNormalized VALUES (7, 'testMediaNormalized7', DATE '2024-01-02', 20);
INSERT INTO MediaNormalized VALUES (8, 'testMediaNormalized8', DATE '2024-01-03', 30);
INSERT INTO MediaNormalized VALUES (9, 'testMediaNormalized9', DATE '2024-01-04', 40);
INSERT INTO MediaNormalized VALUES (10, 'testMediaNormalized10', DATE '2024-01-05', 50);
INSERT INTO MediaNormalized VALUES (11, 'testMediaNormalized11', DATE '2024-01-01', 10);
INSERT INTO MediaNormalized VALUES (12, 'testMediaNormalized12', DATE '2024-01-02', 20);
INSERT INTO MediaNormalized VALUES (13, 'testMediaNormalized13', DATE '2024-01-03', 30);
INSERT INTO MediaNormalized VALUES (14, 'testMediaNormalized14', DATE '2024-01-04', 40);
INSERT INTO MediaNormalized VALUES (15, 'testMediaNormalized15', DATE '2024-01-05', 50);
 
INSERT INTO VODs VALUES (1, 'testGenre1', 'testLivestreamerNormalized1');
INSERT INTO VODs VALUES (2, 'testGenre2', 'testLivestreamerNormalized2');
INSERT INTO VODs VALUES (3, 'testGenre3', 'testLivestreamerNormalized3');
INSERT INTO VODs VALUES (4, 'testGenre4', 'testLivestreamerNormalized4');
INSERT INTO VODs VALUES (5, 'testGenre5', 'testLivestreamerNormalized5');
 
INSERT INTO Movie VALUES (6, 'testGenre1');
INSERT INTO Movie VALUES (7, 'testGenre2');
INSERT INTO Movie VALUES (8, 'testGenre3');
INSERT INTO Movie VALUES (9, 'testGenre4');
INSERT INTO Movie VALUES (10, 'testGenre5');
 
INSERT INTO Episode VALUES (11, 1, 1);
INSERT INTO Episode VALUES (12, 2, 2);
INSERT INTO Episode VALUES (13, 3, 3);
INSERT INTO Episode VALUES (14, 4, 4);
INSERT INTO Episode VALUES (15, 5, 5);
 
INSERT INTO Livestream VALUES (1, 'testLivestream1', 'testLivestreamerNormalized1', 100, 10, 'testGenre1');
INSERT INTO Livestream VALUES (2, 'testLivestream2', 'testLivestreamerNormalized2', 200, 20, 'testGenre2');
INSERT INTO Livestream VALUES (3, 'testLivestream3', 'testLivestreamerNormalized3', 300, 30, 'testGenre3');
INSERT INTO Livestream VALUES (4, 'testLivestream4', 'testLivestreamerNormalized4', 400, 40, 'testGenre4');
INSERT INTO Livestream VALUES (5, 'testLivestream5', 'testLivestreamerNormalized5', 500, 50, 'testGenre5');
 
INSERT INTO ChatRoom VALUES (1, 'testChatRoom1', DATE '2024-01-01', 1);
INSERT INTO ChatRoom VALUES (2, 'testChatRoom2', DATE '2024-01-02', 2);
INSERT INTO ChatRoom VALUES (3, 'testChatRoom3', DATE '2024-01-03', 3);
INSERT INTO ChatRoom VALUES (4, 'testChatRoom4', DATE '2024-01-04', 4);
INSERT INTO ChatRoom VALUES (5, 'testChatRoom5', DATE '2024-01-05', 5);
 
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:00:00', 'testMessage1', 'testViewerNormalized1');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:01:00', 'testMessage2', 'testViewerNormalized2');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:02:00', 'testMessage3', 'testViewerNormalized3');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:03:00', 'testMessage4', 'testViewerNormalized4');
INSERT INTO Message VALUES (TIMESTAMP '2024-01-01 10:04:00', 'testMessage5', 'testViewerNormalized5');
 
INSERT INTO Posts VALUES (1, TIMESTAMP '2024-01-01 10:00:00', 'testViewerNormalized1');
INSERT INTO Posts VALUES (2, TIMESTAMP '2024-01-01 10:01:00', 'testViewerNormalized2');
INSERT INTO Posts VALUES (3, TIMESTAMP '2024-01-01 10:02:00', 'testViewerNormalized3');
INSERT INTO Posts VALUES (4, TIMESTAMP '2024-01-01 10:03:00', 'testViewerNormalized4');
INSERT INTO Posts VALUES (5, TIMESTAMP '2024-01-01 10:04:00', 'testViewerNormalized5');
 
INSERT INTO Moderates VALUES ('testViewerNormalized1', 1);
INSERT INTO Moderates VALUES ('testViewerNormalized2', 2);
INSERT INTO Moderates VALUES ('testViewerNormalized3', 3);
INSERT INTO Moderates VALUES ('testViewerNormalized4', 4);
INSERT INTO Moderates VALUES ('testViewerNormalized5', 5);
 
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized1');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized2');
INSERT INTO Subscribes VALUES ('testViewerNormalized3', 'testLivestreamerNormalized3');
INSERT INTO Subscribes VALUES ('testViewerNormalized4', 'testLivestreamerNormalized4');
INSERT INTO Subscribes VALUES ('testViewerNormalized5', 'testLivestreamerNormalized5');
 
-- add to demostrate the Q7 better
INSERT INTO Livestream VALUES (6,  'testLivestream6',  'testLivestreamerNormalized1', 150,  25, 'testGenre2');
INSERT INTO Livestream VALUES (7,  'testLivestream7',  'testLivestreamerNormalized1', 250,  40, 'testGenre1');
INSERT INTO Livestream VALUES (8,  'testLivestream8',  'testLivestreamerNormalized1',  50,  15, 'testGenre3');
INSERT INTO Livestream VALUES (9,  'testLivestream9',  'testLivestreamerNormalized2', 350,  35, 'testGenre1');
INSERT INTO Livestream VALUES (10, 'testLivestream10', 'testLivestreamerNormalized2', 180,  20, 'testGenre2');
INSERT INTO Livestream VALUES (11, 'testLivestream11', 'testLivestreamerNormalized3', 420,  45, 'testGenre3');
INSERT INTO Livestream VALUES (12, 'testLivestream12', 'testLivestreamerNormalized3',  80,  10, 'testGenre1');
INSERT INTO Livestream VALUES (13, 'testLivestream13', 'testLivestreamerNormalized3', 600,  60, 'testGenre5');
INSERT INTO Livestream VALUES (14, 'testLivestream14', 'testLivestreamerNormalized3',  90,  30, 'testGenre2');
INSERT INTO Livestream VALUES (15, 'testLivestream15', 'testLivestreamerNormalized4', 500,  55, 'testGenre4');
INSERT INTO Livestream VALUES (16, 'testLivestream16', 'testLivestreamerNormalized5', 700,  50, 'testGenre5');
INSERT INTO Livestream VALUES (17, 'testLivestream17', 'testLivestreamerNormalized5', 120,  30, 'testGenre1');
INSERT INTO Livestream VALUES (18, 'testLivestream18', 'testLivestreamerNormalized5', 800,  40, 'testGenre3');
INSERT INTO Livestream VALUES (19, 'testLivestream19', 'testLivestreamerNormalized5', 950,  35, 'testGenre2');
INSERT INTO Livestream VALUES (20, 'testLivestream20', 'testLivestreamerNormalized5', 300,  25, 'testGenre4');
 
--add to show division
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized2');
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized3');
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized4');
INSERT INTO Subscribes VALUES ('testViewerNormalized1', 'testLivestreamerNormalized5');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized1');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized3');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized4');
INSERT INTO Subscribes VALUES ('testViewerNormalized2', 'testLivestreamerNormalized5');
INSERT INTO Subscribes VALUES ('testViewerNormalized3', 'testLivestreamerNormalized1');
INSERT INTO Subscribes VALUES ('testViewerNormalized3', 'testLivestreamerNormalized2');
 
>>>>>>> 2ea9753bdc7cf5fb7bfd60a35cf937dc0b0ada0b
-- DID BY CAELAN