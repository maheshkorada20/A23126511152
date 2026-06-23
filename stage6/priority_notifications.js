const http = require('http');
const { Log } = require('../../logging-middleware/src/index.js');

class MaxHeapNotificationQueue {
  constructor() {
    this.heap = [];
    this.size = 0;
    this.maxSize = 10;
  }

  parent(index) {
    return Math.floor((index - 1) / 2);
  }

  leftChild(index) {
    return 2 * index + 1;
  }

  rightChild(index) {
    return 2 * index + 2;
  }

  swap(i, j) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
  }

  compare(a, b) {
    if (a.score !== b.score) {
      return a.score - b.score;
    }
    return new Date(a.Timestamp) - new Date(b.Timestamp);
  }

  insert(notification) {
    const scoredNotification = this.scoreNotification(notification);

    if (this.size < this.maxSize) {
      this.heap[this.size] = scoredNotification;
      this.size++;
      this.heapifyUp(this.size - 1);
    } else if (scoredNotification.score > this.heap[0].score) {
      this.heap[0] = scoredNotification;
      this.heapifyDown(0);
    }

    return this.size;
  }

  heapifyUp(index) {
    while (index > 0) {
      const parentIndex = this.parent(index);
      if (this.compare(this.heap[index], this.heap[parentIndex]) > 0) {
        this.swap(index, parentIndex);
        index = parentIndex;
      } else {
        break;
      }
    }
  }

  heapifyDown(index) {
    while (true) {
      let largest = index;
      const left = this.leftChild(index);
      const right = this.rightChild(index);

      if (
        left < this.size &&
        this.compare(this.heap[left], this.heap[largest]) > 0
      ) {
        largest = left;
      }

      if (
        right < this.size &&
        this.compare(this.heap[right], this.heap[largest]) > 0
      ) {
        largest = right;
      }

      if (largest !== index) {
        this.swap(index, largest);
        index = largest;
      } else {
        break;
      }
    }
  }

  scoreNotification(notification) {
    let typeScore = 0;

    switch (notification.Type) {
      case 'Placement':
        typeScore = 100;
        break;
      case 'Result':
        typeScore = 50;
        break;
      case 'Event':
        typeScore = 25;
        break;
      default:
        typeScore = 10;
    }

    const timestamp = new Date(notification.Timestamp).getTime();
    const now = Date.now();
    const ageMs = now - timestamp;
    const ageHours = ageMs / (1000 * 60 * 60);

    let recencyBonus = 0;
    if (ageHours <= 1) {
      recencyBonus = 50;
    } else if (ageHours <= 6) {
      recencyBonus = 30;
    } else if (ageHours <= 24) {
      recencyBonus = 15;
    } else if (ageHours <= 72) {
      recencyBonus = 5;
    }

    const totalScore = typeScore + recencyBonus;

    return {
      ...notification,
      score: totalScore,
      typeScore,
      recencyBonus,
      ageHours: Math.round(ageHours * 10) / 10
    };
  }

  getTopK() {
    const result = [];
    for (let i = 0; i < this.size; i++) {
      result.push(this.heap[i]);
    }

    result.sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score;
      }
      return new Date(b.Timestamp) - new Date(a.Timestamp);
    });

    return result;
  }

  clear() {
    this.heap = [];
    this.size = 0;
  }

  getSize() {
    return this.size;
  }
}

async function fetchNotificationsFromAPI(studentID) {
  return new Promise((resolve, reject) => {
    const apiUrl = 'http://4.224.186.213/evaluation-service/notifications';
    const requestOptions = {
      hostname: '4.224.186.213',
      path: `/evaluation-service/notifications?studentID=${studentID}`,
      method: 'GET',
      timeout: 10000,
      headers: {
        'Authorization': 'Bearer token-required',
        'User-Agent': 'Priority-Notifications-Service/1.0'
      }
    };

    const req = http.request(requestOptions, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const parsed = JSON.parse(data);
            const notifications = Array.isArray(parsed) ? parsed : parsed.data || [];
            resolve(notifications);
          } catch (error) {
            reject(new Error(`Failed to parse notifications: ${error.message}`));
          }
        } else {
          reject(new Error(`API returned ${res.statusCode}: ${data.substring(0, 100)}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('API request timeout'));
    });

    req.end();
  });
}

function validateNotifications(notifications) {
  if (!Array.isArray(notifications)) {
    throw new Error('Notifications must be an array');
  }

  notifications.forEach((notification, index) => {
    if (!notification.ID || typeof notification.ID !== 'string') {
      throw new Error(`Notification ${index}: ID is required`);
    }

    if (!notification.Type || typeof notification.Type !== 'string') {
      throw new Error(`Notification ${index}: Type is required`);
    }

    if (!notification.Message || typeof notification.Message !== 'string') {
      throw new Error(`Notification ${index}: Message is required`);
    }

    if (!notification.Timestamp || typeof notification.Timestamp !== 'string') {
      throw new Error(`Notification ${index}: Timestamp is required`);
    }

    try {
      new Date(notification.Timestamp);
    } catch (error) {
      throw new Error(`Notification ${index}: Invalid Timestamp format`);
    }
  });

  return true;
}

function filterUnreadNotifications(notifications) {
  return notifications.filter((notification) => {
    const isRead = notification.isRead === true || notification.read === true;
    return !isRead;
  });
}

async function getPriorityNotifications(studentID) {
  try {
    await Log(
      'backend',
      'info',
      'controller',
      `Priority notifications request for student: ${studentID}`
    );

    if (!studentID || typeof studentID !== 'string') {
      throw new Error('Student ID is required and must be a string');
    }

    await Log('backend', 'debug', 'controller', 'Fetching notifications from API');

    let notifications = await fetchNotificationsFromAPI(studentID);

    if (!Array.isArray(notifications) || notifications.length === 0) {
      notifications = [];
      await Log('backend', 'info', 'controller', 'No notifications returned from API');
    } else {
      await Log(
        'backend',
        'info',
        'controller',
        `Received ${notifications.length} notifications from API`
      );
    }

    validateNotifications(notifications);

    await Log('backend', 'debug', 'controller', 'Filtering unread notifications');

    const unreadNotifications = filterUnreadNotifications(notifications);

    await Log(
      'backend',
      'info',
      'controller',
      `Found ${unreadNotifications.length} unread notifications`
    );

    await Log('backend', 'debug', 'controller', 'Building priority queue');

    const priorityQueue = new MaxHeapNotificationQueue();

    for (const notification of unreadNotifications) {
      priorityQueue.insert(notification);
    }

    await Log(
      'backend',
      'info',
      'controller',
      `Priority queue built with ${priorityQueue.getSize()} notifications`
    );

    await Log('backend', 'debug', 'controller', 'Retrieving top 10 notifications');

    const topNotifications = priorityQueue.getTopK();

    const result = {
      success: true,
      data: {
        notifications: topNotifications.map((notification) => ({
          ID: notification.ID,
          Type: notification.Type,
          Message: notification.Message,
          Timestamp: notification.Timestamp,
          score: notification.score,
          typeScore: notification.typeScore,
          recencyBonus: notification.recencyBonus,
          ageHours: notification.ageHours
        })),
        totalCount: topNotifications.length,
        maxCapacity: 10,
        statistics: {
          placementCount: topNotifications.filter((n) => n.Type === 'Placement').length,
          resultCount: topNotifications.filter((n) => n.Type === 'Result').length,
          eventCount: topNotifications.filter((n) => n.Type === 'Event').length,
          averageScore: Math.round(
            topNotifications.reduce((sum, n) => sum + n.score, 0) / topNotifications.length
          ),
          totalUnread: unreadNotifications.length
        }
      }
    };

    await Log(
      'backend',
      'info',
      'controller',
      `Priority notifications response prepared: ${topNotifications.length} notifications`
    );

    return result;
  } catch (error) {
    await Log('backend', 'error', 'controller', `Error getting priority notifications: ${error.message}`);
    throw error;
  }
}

async function handlePriorityNotificationsRequest(req, res) {
  try {
    await Log('backend', 'info', 'handler', 'Priority notifications request received');

    const url = new URL(req.url, `http://${req.headers.host}`);
    const studentID = url.searchParams.get('studentID');

    if (!studentID) {
      await Log('backend', 'warn', 'handler', 'Missing studentID parameter');
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: false,
        error: { code: 'MISSING_PARAMETER', message: 'studentID query parameter is required' }
      }));
      return;
    }

    const result = await getPriorityNotifications(studentID);

    await Log('backend', 'info', 'handler', 'Priority notifications handler completed successfully');

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
  } catch (error) {
    await Log('backend', 'error', 'handler', `Handler error: ${error.message}`);

    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: error.message }
    }));
  }
}

async function demonstratePriorityQueue() {
  const sampleNotifications = [
    {
      ID: '1',
      Type: 'Event',
      Message: 'Tech fest this weekend',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      isRead: false
    },
    {
      ID: '2',
      Type: 'Result',
      Message: 'Exam results available',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
      isRead: false
    },
    {
      ID: '3',
      Type: 'Placement',
      Message: 'Microsoft hiring for internship',
      Timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
      isRead: false
    },
    {
      ID: '4',
      Type: 'Placement',
      Message: 'Google hiring for full-time roles',
      Timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      isRead: false
    },
    {
      ID: '5',
      Type: 'Result',
      Message: 'Assignment grades posted',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      isRead: false
    },
    {
      ID: '6',
      Type: 'Event',
      Message: 'Sports day registration open',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      isRead: false
    },
    {
      ID: '7',
      Type: 'Placement',
      Message: 'Adobe hiring for product engineers',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      isRead: false
    },
    {
      ID: '8',
      Type: 'Result',
      Message: 'Midterm exam results',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
      isRead: false
    },
    {
      ID: '9',
      Type: 'Event',
      Message: 'Hackathon announcement',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
      isRead: false
    },
    {
      ID: '10',
      Type: 'Placement',
      Message: 'Amazon hiring for software developers',
      Timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      isRead: false
    },
    {
      ID: '11',
      Type: 'Result',
      Message: 'GPA calculation updated',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
      isRead: false
    },
    {
      ID: '12',
      Type: 'Event',
      Message: 'Career fair next month',
      Timestamp: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
      isRead: false
    }
  ];

  await Log('backend', 'info', 'domain', 'Demonstrating priority queue with sample data');

  const queue = new MaxHeapNotificationQueue();

  for (const notification of sampleNotifications) {
    queue.insert(notification);
  }

  await Log(
    'backend',
    'info',
    'domain',
    `Priority queue populated with ${sampleNotifications.length} notifications`
  );

  const topNotifications = queue.getTopK();

  const output = {
    success: true,
    data: {
      totalNotifications: sampleNotifications.length,
      topKCount: topNotifications.length,
      topNotifications: topNotifications.map((n) => ({
        rank: topNotifications.indexOf(n) + 1,
        ID: n.ID,
        Type: n.Type,
        Message: n.Message,
        Timestamp: n.Timestamp,
        Score: n.score,
        TypeScore: n.typeScore,
        RecencyBonus: n.recencyBonus,
        AgeHours: n.ageHours
      })),
      statistics: {
        placementCount: topNotifications.filter((n) => n.Type === 'Placement').length,
        resultCount: topNotifications.filter((n) => n.Type === 'Result').length,
        eventCount: topNotifications.filter((n) => n.Type === 'Event').length,
        averageScore: Math.round(
          topNotifications.reduce((sum, n) => sum + n.score, 0) / topNotifications.length
        ),
        minScore: Math.min(...topNotifications.map((n) => n.score)),
        maxScore: Math.max(...topNotifications.map((n) => n.score))
      },
      scoringFormula: {
        placementScore: 100,
        resultScore: 50,
        eventScore: 25,
        recencyBonus: {
          lessThan1Hour: 50,
          lessThan6Hours: 30,
          lessThan24Hours: 15,
          lessThan72Hours: 5,
          moreThan72Hours: 0
        }
      },
      complexityAnalysis: {
        insertion: 'O(log k) per insertion, k=10',
        totalInsertionTime: 'O(n log k) where n=notifications',
        spaceComplexity: 'O(k) where k=10 (max heap)',
        topKRetrieval: 'O(k log k) for sorting results'
      }
    }
  };

  await Log(
    'backend',
    'info',
    'domain',
    `Demo output prepared: Top ${topNotifications.length} from ${sampleNotifications.length} notifications`
  );

  return output;
}

if (require.main === module) {
  (async () => {
    try {
      await Log('backend', 'info', 'handler', 'Stage 6 Priority Notifications Demo started');

      const demoOutput = await demonstratePriorityQueue();

      process.stdout.write(JSON.stringify(demoOutput, null, 2));
      process.stdout.write('\n');

      await Log('backend', 'info', 'handler', 'Stage 6 demo completed successfully');
    } catch (error) {
      await Log('backend', 'error', 'handler', `Demo error: ${error.message}`);
      process.stderr.write(`Error: ${error.message}\n`);
      process.exit(1);
    }
  })();
}

module.exports = {
  MaxHeapNotificationQueue,
  getPriorityNotifications,
  handlePriorityNotificationsRequest,
  fetchNotificationsFromAPI,
  validateNotifications,
  filterUnreadNotifications,
  demonstratePriorityQueue
};
