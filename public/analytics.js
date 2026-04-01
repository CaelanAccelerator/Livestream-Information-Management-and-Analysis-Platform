// Chart instances
let avgViewsChart = null;
let newChannelsChart = null;
let topChannelsChart = null;
let subscriberTierChart = null;

// init
async function initializeRequirementQueries() {
  await setupQ1();
  await setupQ2();
  await setupQ3();
  await setupQ4();
  await setupQ5();
}

// helper for error input handling
const setMessage = (text, eleID) => {
  const messageEl = document.getElementById(eleID);
  if (!messageEl) return;
  messageEl.textContent = text;
};

async function loadQ1AllVods() {
  const tableBody = document.querySelector("#q1AllVodsTable tbody");
  if (!tableBody) return;

  try {
    const response = await fetch("/videos");
    const result = await response.json();
    const rows = result.data || [];

    tableBody.innerHTML = "";

    if (rows.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="6">No VOD data found.</td></tr>';
      return;
    }

    rows.forEach((row) => {
      const tr = tableBody.insertRow();
      tr.insertCell(0).textContent = row[0];
      tr.insertCell(1).textContent = row[1];
      tr.insertCell(2).textContent = String(row[2]).split("T")[0];
      tr.insertCell(3).textContent = row[3];
      tr.insertCell(4).textContent = row[4];
      tr.insertCell(5).textContent = row[5];
    });
  } catch (error) {
    tableBody.innerHTML =
      '<tr><td colspan="6">Failed to load VOD data.</td></tr>';
  }
}

async function setupQ1() {
  const button = document.getElementById("q1InsertBtn");
  if (!button) return;

  button.onclick = async () => {
    const mediaID = Number(document.getElementById("q1MediaID").value);
    const name = document.getElementById("q1Name").value.trim();
    const uploadDate = document.getElementById("q1UploadDate").value;
    const duration = Number(document.getElementById("q1Duration").value);
    const genreName = document.getElementById("q1GenreName").value.trim();
    const uploadStreamer = document
      .getElementById("q1UploadStreamer")
      .value.trim();

    if (
      !mediaID ||
      !name ||
      !uploadDate ||
      !duration ||
      !genreName ||
      !uploadStreamer
    ) {
      setMessage("Please complete all fields.", "q1Message");
      return;
    }

    try {
      setMessage("Submitting...", "q1Message");
      const response = await fetch("/requirement/insert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaID,
          name,
          uploadDate,
          duration,
          genreName,
          uploadStreamer,
        }),
      });
      const result = await response.json();

      if (response.ok && result.success) {
        setMessage("Insert succeeded.", "q1Message");
        await loadQ1AllVods();
      } else {
        setMessage(result.message || "Insert failed.", "q1Message");
      }
    } catch (error) {
      setMessage("Insert request failed.", "q1Message");
    }
  };

  // Load side-table data without blocking button click binding.
  loadQ1AllVods();
}

async function setupQ2() {
  const loadQ2AllStreams = async () => {
    const tableBody = document.querySelector("#q2AllStreamsTable tbody");
    if (!tableBody) return;

    try {
      const response = await fetch("/streams");
      const result = await response.json();
      const rows = result.data || [];

      tableBody.innerHTML = "";

      if (rows.length === 0) {
        tableBody.innerHTML =
          '<tr><td colspan="6">No livestream data found.</td></tr>';
        return;
      }

      rows.forEach((row) => {
        const tr = tableBody.insertRow();
        tr.insertCell(0).textContent = row[0];
        tr.insertCell(1).textContent = row[1];
        tr.insertCell(2).textContent = row[2];
        tr.insertCell(3).textContent = row[3];
        tr.insertCell(4).textContent = row[4];
        tr.insertCell(5).textContent = row[5];
      });
    } catch (error) {
      tableBody.innerHTML =
        '<tr><td colspan="6">Failed to load livestream data.</td></tr>';
    }
  };

  const loadStreamOptions = async () => {
    const streamSelect = document.getElementById("q2StreamID");
    if (!streamSelect) return;

    try {
      const response = await fetch("/streams");
      const result = await response.json();

      streamSelect.innerHTML = '<option value="">Select Stream ID...</option>';
      (result.data || []).forEach((stream) => {
        const option = document.createElement("option");
        option.value = stream[0];
        option.textContent = `${stream[0]} - ${stream[1]}`;
        streamSelect.appendChild(option);
      });
    } catch (error) {
      setMessage("Failed to load streams.", "q2Message");
    }
  };

  await loadStreamOptions();
  loadQ2AllStreams();

  const button = document.getElementById("q2UpdateBtn");
  if (!button) return;

  button.onclick = async () => {
    const streamID = Number(document.getElementById("q2StreamID").value);
    if (!streamID) {
      setMessage("Please select a stream.", "q2Message");
      return;
    }

    const updates = {};
    const streamName = document.getElementById("q2StreamName").value;
    const viewCount = document.getElementById("q2ViewCount").value;
    const duration = document.getElementById("q2Duration").value;
    const genreName = document.getElementById("q2GenreName").value;

    if (streamName) updates.streamName = streamName;
    if (viewCount !== "") updates.viewCount = Number(viewCount);
    if (duration !== "") updates.duration = Number(duration);
    if (genreName) updates.genreName = genreName;

    if (Object.keys(updates).length === 0) {
      setMessage("one field at leats.", "q2Message");
      return;
    }

    try {
      const response = await fetch("/requirement/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ streamID, updates }),
      });
      const result = await response.json();

      if (response.ok && result.success) {
        setMessage("update succeeded.", "q2Message");
        await loadStreamOptions();
        await loadQ2AllStreams();
      } else {
        setMessage(result.message || "update failed.", "q2Message");
      }
    } catch (error) {
      setMessage("update request failed.", "q2Message");
    }
  };
}

async function setupQ3() {
  const loadViewerOptions = async () => {
    const viewerSelect = document.getElementById("q3ViewerUsername");
    if (!viewerSelect) return;

    try {
      const response = await fetch("/viewers");
      const result = await response.json();

      viewerSelect.innerHTML = '<option value="">Select Viewer...</option>';
      (result.data || []).forEach((viewer) => {
        const option = document.createElement("option");
        option.value = viewer[0];
        option.textContent = viewer[0];
        viewerSelect.appendChild(option);
      });
    } catch (error) {
      setMessage("Failed to load viewers.", "q3Message");
    }
  };

  await loadViewerOptions();

  const button = document.getElementById("q3DeleteBtn");
  if (!button) return;

  button.onclick = async () => {
    const username = document.getElementById("q3ViewerUsername").value;
    if (!username) {
      setMessage("Please select a viewer.", "q3Message");
      return;
    }

    try {
      const response = await fetch("/viewers/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const result = await response.json();

      if (response.ok && result.success) {
        setMessage("delete succeeded.", "q3Message");
        await loadViewerOptions();
      } else {
        setMessage("delete failed.", "q3Message");
      }
    } catch (error) {
      setMessage("delete request failed.", "q3Message");
    }
  };
}

async function setupQ4() {
  const attributes = ["showID", "showName", "numberOfEpisodes", "genreName"];
  const operators = ["=", ">", "<", ">=", "<=", "!=", "LIKE"];
  const connectors = ["AND", "OR"];

  const addConditionRow = () => {
    const box = document.getElementById("q4Conditions");
    if (!box) return;

    const row = document.createElement("div");
    row.style.marginBottom = "8px";

    const connector = document.createElement("select");
    connector.className = "q4-connector";
    connectors.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      connector.appendChild(option);
    });
    if (box.children.length === 0) connector.disabled = true;

    const attr = document.createElement("select");
    attr.className = "q4-attribute";
    attributes.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      attr.appendChild(option);
    });

    const op = document.createElement("select");
    op.className = "q4-operator";
    operators.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      op.appendChild(option);
    });

    const val = document.createElement("input");
    val.className = "q4-value";
    val.placeholder = "Value";

    const del = document.createElement("button");
    del.textContent = "Remove";
    del.onclick = () => row.remove();

    row.appendChild(connector);
    row.appendChild(attr);
    row.appendChild(op);
    row.appendChild(val);
    row.appendChild(del);
    box.appendChild(row);
  };

  const collectConditions = () => {
    const rows = document.querySelectorAll("#q4Conditions > div");
    const out = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const attribute = r.querySelector(".q4-attribute").value;
      const operator = r.querySelector(".q4-operator").value;
      const value = r.querySelector(".q4-value").value;
      const connector = r.querySelector(".q4-connector").value;

      if (value === "") return null;

      const condition = { attribute, operator, value };
      if (i > 0) condition.connector = connector;
      out.push(condition);
    }

    return out;
  };

  const renderTable = (rows) => {
    const body = document.querySelector("#q4ResultTable tbody");
    if (!body) return;

    body.innerHTML = "";
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="4">No rows found</td></tr>';
      return;
    }

    rows.forEach((row) => {
      const tr = body.insertRow();
      tr.insertCell(0).textContent = row[0];
      tr.insertCell(1).textContent = row[1];
      tr.insertCell(2).textContent = row[2];
      tr.insertCell(3).textContent = row[3];
    });
  };

  addConditionRow();

  const addBtn = document.getElementById("q4AddConditionBtn");
  if (addBtn) addBtn.onclick = addConditionRow;

  const searchBtn = document.getElementById("q4SearchBtn");
  if (!searchBtn) return;

  searchBtn.onclick = async () => {
    const conditions = collectConditions();
    if (!conditions) {
      setMessage("Please complete all condition values.", "q4Message");
      return;
    }

    try {
      const response = await fetch("/requirement/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conditions }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage(result.message || "Selection failed.", "q4Message");
        return;
      }

      renderTable(result.data || []);
      setMessage("selection succeeded.", "q4Message");
    } catch (error) {
      setMessage("selection request failed.", "q4Message");
    }
  };
}

async function setupQ5() {
  const moveSelectedOptions = (fromId, toId) => {
    const from = document.getElementById(fromId);
    const to = document.getElementById(toId);
    if (!from || !to) return;

    Array.from(from.selectedOptions).forEach((option) => {
      to.appendChild(option);
    });
  };

  const moveOption = (selectId, delta) => {
    const select = document.getElementById(selectId);
    if (!select || select.selectedIndex < 0) return;

    const oldIndex = select.selectedIndex;
    const newIndex = oldIndex + delta;
    if (newIndex < 0 || newIndex >= select.options.length) return;

    const current = select.options[oldIndex];
    const target = select.options[newIndex];
    if (delta > 0) select.insertBefore(target, current);
    else select.insertBefore(current, target);

    select.selectedIndex = newIndex;
  };

  const renderTable = (columns, rows) => {
    const table = document.getElementById("q5ResultTable");
    if (!table) return;

    const head = table.querySelector("thead");
    const body = table.querySelector("tbody");
    head.innerHTML = "";
    body.innerHTML = "";

    const headRow = document.createElement("tr");
    columns.forEach((col) => {
      const th = document.createElement("th");
      th.textContent = col;
      headRow.appendChild(th);
    });
    head.appendChild(headRow);

    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="${columns.length}">No rows found</td></tr>`;
      return;
    }

    rows.forEach((row) => {
      const tr = document.createElement("tr");
      row.forEach((value) => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  };

  const addColBtn = document.getElementById("q5AddColumnBtn");
  const removeColBtn = document.getElementById("q5RemoveColumnBtn");
  const upColBtn = document.getElementById("q5MoveUpBtn");
  const downColBtn = document.getElementById("q5MoveDownBtn");
  const projectBtn = document.getElementById("q5ProjectBtn");

  if (addColBtn)
    addColBtn.onclick = () =>
      moveSelectedOptions("q5AvailableColumns", "q5SelectedColumns");
  if (removeColBtn)
    removeColBtn.onclick = () =>
      moveSelectedOptions("q5SelectedColumns", "q5AvailableColumns");
  if (upColBtn) upColBtn.onclick = () => moveOption("q5SelectedColumns", -1);
  if (downColBtn) downColBtn.onclick = () => moveOption("q5SelectedColumns", 1);
  if (!projectBtn) return;

  projectBtn.onclick = async () => {
    const selectedAttributes = Array.from(
      document.getElementById("q5SelectedColumns").options,
    ).map((o) => o.value);
    if (!selectedAttributes.length) {
      setMessage("Please select at least one column.", "q5Message");
      return;
    }

    try {
      const response = await fetch("/requirement/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedAttributes }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage("Projection failed.", "q5Message");
        return;
      }

      renderTable(result.columns || selectedAttributes, result.data || []);
      setMessage("Projection succeeded.", "q5Message");
    } catch (error) {
      setMessage("Projection request failed.", "q5Message");
    }
  };
}

// Load all analytics data
async function loadAnalytics() {
  try {
    await Promise.all([
      loadGenreStats(),
      loadAvgViewsByGenre(),
      loadNewChannels(),
      loadTopChannels(),
      loadChannelSelect(),
      loadSuperFans(),
    ]);
  } catch (error) {
    console.error("Error loading analytics:", error);
  }
}

// Load genre statistics for overview cards
async function loadGenreStats() {
  try {
    const [genreRes, streamRes, channelRes] = await Promise.all([
      fetch("/genres"),
      fetch("/streams"),
      fetch("/livestreamers"),
    ]);

    const genres = await genreRes.json();
    const streams = await streamRes.json();
    const channels = await channelRes.json();

    const genreCount = (genres.data || []).length;
    const streamCount = (streams.data || []).length;
    const channelCount = (channels.data || []).length;

    const totalViews = (streams.data || []).reduce(
      (sum, stream) => sum + (stream[3] || 0),
      0,
    );
    const avgViews = streamCount > 0 ? Math.round(totalViews / streamCount) : 0;

    document.getElementById("totalGenres").textContent = genreCount;
    document.getElementById("totalStreams").textContent = streamCount;
    document.getElementById("avgViewers").textContent =
      avgViews.toLocaleString();
    document.getElementById("totalChannels").textContent = channelCount;
  } catch (error) {
    console.error("Error loading stats:", error);
  }
}

// Load average views by genre
async function loadAvgViewsByGenre() {
  try {
    const response = await fetch("/requirement/groupBy");
    const result = await response.json();

    if (result.success && result.data && result.data.length > 0) {
      const genres = result.data.map((item) => item[0]);
      const avgViews = result.data.map((item) => Math.round(item[1]));

      const tableBody = document.querySelector("#avgViewsTable tbody");
      if (tableBody) {
        tableBody.innerHTML = "";
        result.data.forEach((item) => {
          const row = tableBody.insertRow();
          row.insertCell(0).textContent = item[0];
          row.insertCell(1).textContent = Math.round(item[1]).toLocaleString();
        });
      }

      if (avgViewsChart) {
        avgViewsChart.destroy();
      }

      const canvas = document.getElementById("avgViewsChart");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        avgViewsChart = new Chart(ctx, {
          type: "bar",
          data: {
            labels: genres,
            datasets: [
              {
                label: "Average Views",
                data: avgViews,
                backgroundColor: "purple",
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: {
                position: "top",
                labels: { color: "#333" },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                title: {
                  display: true,
                  text: "Average Views",
                  color: "#333",
                },
              },
              x: {
                title: {
                  display: true,
                  text: "Genre",
                  color: "#333",
                },
              },
            },
          },
        });
      }
    }
  } catch (error) {
    console.error("Error loading avg views by genre:", error);
    const tableBody = document.querySelector("#avgViewsTable tbody");
    if (tableBody) {
      tableBody.innerHTML = '<tr><td colspan="2">Error loading data</td></tr>';
    }
  }
}

// Load channels with fewer than 10 streams
async function loadNewChannels() {
  try {
    const response = await fetch("/requirement/having");
    const result = await response.json();

    if (result.success && result.data) {
      const channels = result.data.map((item) => item[0]);
      const streamCounts = result.data.map((item) => item[1]);

      // Update table
      const tableBody = document.querySelector("#newChannelsTable tbody");
      if (tableBody) {
        tableBody.innerHTML = "";
        if (result.data.length === 0) {
          tableBody.innerHTML =
            '<tr><td colspan="2">No new channels found</td></tr>';
        } else {
          result.data.forEach((item) => {
            const row = tableBody.insertRow();
            row.insertCell(0).textContent = item[0];
            row.insertCell(1).textContent = item[1];
          });
        }
      }

      // Update chart
      if (newChannelsChart) {
        newChannelsChart.destroy();
      }

      const canvas = document.getElementById("newChannelsChart");
      if (canvas && channels.length > 0) {
        const ctx = canvas.getContext("2d");
        newChannelsChart = new Chart(ctx, {
          type: "bar",
          data: {
            labels: channels,
            datasets: [
              {
                label: "Number of Streams",
                data: streamCounts,
                backgroundColor: "red",
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: {
                position: "top",
                labels: { color: "#333" },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                title: {
                  display: true,
                  text: "Stream Count",
                  color: "#333",
                },
              },
            },
          },
        });
      }
    }
  } catch (error) {
    console.error("Error loading new channels:", error);
  }
}

// Load top performing channels
async function loadTopChannels() {
  try {
    const response = await fetch("/requirement/nested-aggregation");
    const result = await response.json();

    if (result.success && result.data) {
      // Fetch all streams to calculate averages for all channels
      const streamsResponse = await fetch("/streams");
      const streamsResult = await streamsResponse.json();

      if (streamsResult.success || streamsResult.data) {
        // Calculate average views for all channels
        const channelViews = {};
        const streams = streamsResult.data || [];

        streams.forEach((stream) => {
          const channelName = stream[2]; // channelName is at index 2
          const viewCount = stream[3]; // viewCount is at index 3

          if (!channelViews[channelName]) {
            channelViews[channelName] = { total: 0, count: 0 };
          }
          channelViews[channelName].total += viewCount;
          channelViews[channelName].count += 1;
        });

        // Calculate averages and sort
        const allChannels = Object.keys(channelViews).map((channel) => ({
          channelName: channel,
          avgViews: Math.round(
            channelViews[channel].total / channelViews[channel].count,
          ),
        }));

        // Sort by average views descending
        allChannels.sort((a, b) => b.avgViews - a.avgViews);

        // Take top 10 or all if less than 10
        const topChannels = allChannels.slice(0, 10);
        const channels = topChannels.map((item) => item.channelName);
        const avgViews = topChannels.map((item) => item.avgViews);

        // Update table with rankings
        const tableBody = document.querySelector("#topChannelsTable tbody");
        if (tableBody) {
          tableBody.innerHTML = "";
          if (topChannels.length === 0) {
            tableBody.innerHTML =
              '<tr><td colspan="3">No data available</td></tr>';
          } else {
            topChannels.forEach((item, index) => {
              const row = tableBody.insertRow();
              row.insertCell(0).textContent = index + 1;
              row.insertCell(1).textContent = item.channelName;
              row.insertCell(2).textContent = item.avgViews.toLocaleString();
            });
          }
        }

        // Update chart
        if (topChannelsChart) {
          topChannelsChart.destroy();
        }

        const canvas = document.getElementById("topChannelsChart");
        if (canvas && channels.length > 0) {
          const ctx = canvas.getContext("2d");
          topChannelsChart = new Chart(ctx, {
            type: "bar",
            data: {
              labels: channels,
              datasets: [
                {
                  label: "Average Views",
                  data: avgViews,
                  backgroundColor: "teal",
                },
              ],
            },
            options: {
              indexAxis: "y",
              responsive: true,
              maintainAspectRatio: true,
              plugins: {
                legend: {
                  position: "top",
                  labels: { color: "#333" },
                },
              },
              scales: {
                x: {
                  title: {
                    display: true,
                    text: "Average Views",
                    color: "#333",
                  },
                },
              },
            },
          });
        }
      }
    }
  } catch (error) {
    console.error("Error loading top channels:", error);
  }
}

// Load channel select dropdown
async function loadChannelSelect() {
  try {
    const response = await fetch("/livestreamers");
    const result = await response.json();

    const select = document.getElementById("channelSelect");
    if (!select) return;

    select.innerHTML = '<option value="">Select a channel...</option>';

    if (result.data && result.data.length > 0) {
      result.data.forEach((channel) => {
        const option = document.createElement("option");
        option.value = channel[0];
        option.textContent = channel[0];
        select.appendChild(option);
      });

      // Remove existing listener and add new one
      const newSelect = select.cloneNode(true);
      select.parentNode.replaceChild(newSelect, select);
      newSelect.addEventListener("change", (e) => {
        if (e.target.value) {
          loadSubscribersByChannel(e.target.value);
        } else {
          clearSubscribersDisplay();
        }
      });
    } else {
      select.innerHTML = '<option value="">No channels available</option>';
    }
  } catch (error) {
    console.error("Error loading channels:", error);
  }
}

// Load subscribers for a specific channel
async function loadSubscribersByChannel(channelName) {
  try {
    const response = await fetch(
      `/requirement/join/${encodeURIComponent(channelName)}`,
    );
    const result = await response.json();

    if (result.success && result.data) {
      // Update table
      const tableBody = document.querySelector("#subscribersTable tbody");
      if (tableBody) {
        tableBody.innerHTML = "";

        if (result.data.length === 0) {
          tableBody.innerHTML =
            '<tr><td colspan="2">No subscribers for this channel</td></tr>';
        } else {
          result.data.forEach((subscriber) => {
            const row = tableBody.insertRow();
            row.insertCell(0).textContent = subscriber[0];
            row.insertCell(1).textContent = `$${subscriber[1]}`;
          });
        }
      }

      // Update chart - subscription tier distribution
      const tierCounts = {};
      result.data.forEach((sub) => {
        const tier = sub[1];
        tierCounts[tier] = (tierCounts[tier] || 0) + 1;
      });

      const tiers = Object.keys(tierCounts).sort();
      const counts = tiers.map((tier) => tierCounts[tier]);

      if (subscriberTierChart) {
        subscriberTierChart.destroy();
      }

      const canvas = document.getElementById("subscriberTierChart");
      if (canvas) {
        const ctx = canvas.getContext("2d");
        subscriberTierChart = new Chart(ctx, {
          type: "pie",
          data: {
            labels: tiers.map((tier) => `$${tier}`),
            datasets: [
              {
                data: counts,
                backgroundColor: ["red", "blue", "yellow", "teal", "purple"],
                borderWidth: 1,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: {
                position: "top",
                labels: { color: "#333" },
              },
              title: {
                display: true,
                text: "Subscription Tier Distribution",
                color: "#333",
              },
            },
          },
        });
      }
    }
  } catch (error) {
    console.error("Error loading subscribers:", error);
    const tableBody = document.querySelector("#subscribersTable tbody");
    if (tableBody) {
      tableBody.innerHTML =
        '<tr><td colspan="2">Error loading subscribers</td></tr>';
    }
  }
}

// Clear subscribers display when no channel selected
function clearSubscribersDisplay() {
  const tableBody = document.querySelector("#subscribersTable tbody");
  if (tableBody) {
    tableBody.innerHTML =
      '<tr><td colspan="2">Select a channel to view subscribers</td></tr>';
  }

  const canvas = document.getElementById("subscriberTierChart");
  if (canvas && subscriberTierChart) {
    subscriberTierChart.destroy();
    subscriberTierChart = null;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

// Load prolific subscribers
async function loadSuperFans() {
  try {
    const response = await fetch("/requirement/division");
    const result = await response.json();

    const container = document.getElementById("prolificsubscribersList");
    if (!container) return;

    if (result.success && result.data && result.data.length > 0) {
      // Create a table
      const table = document.createElement("table");
      table.className = "data-table";
      table.style.width = "100%";

      // Create table header
      const thead = document.createElement("thead");
      thead.innerHTML = `
                <tr>
                    <th>Username</th>
                </tr>
            `;
      table.appendChild(thead);

      // Create table body
      const tbody = document.createElement("tbody");
      result.data.forEach((fan, index) => {
        const row = tbody.insertRow();
        row.insertCell(0).textContent = fan[0];
      });
      table.appendChild(tbody);

      container.innerHTML = "";
      container.appendChild(table);
    } else {
      container.innerHTML =
        '<div class="empty-message">No prolific subscribers found!</div>';
    }
  } catch (error) {
    console.error("Error loading prolific subscribers:", error);
    const container = document.getElementById("prolificsubscribersList");
    if (container) {
      container.innerHTML =
        '<div class="empty-message">Error loading prolific subscribers</div>';
    }
  }
}

// Helper function to escape HTML
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Initialize analytics page
document.addEventListener("DOMContentLoaded", () => {
  // Small delay because it broke once and this fixed it.
  setTimeout(() => {
    loadAnalytics();
    initializeRequirementQueries();
  }, 100);

  // Auto-refresh every 30 seconds
  let refreshInterval = setInterval(() => {
    loadAnalytics();
  }, 30000);
});
