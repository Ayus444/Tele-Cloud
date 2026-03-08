const axios = require('axios');
const FormData = require('form-data');
const fetch = require('node-fetch');

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID;
const BASE_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

/**
 * Upload a file buffer to Telegram channel
 * Returns { fileId, messageId, thumbnailFileId }
 */
async function uploadToTelegram(buffer, filename, mimeType, category) {
  const form = new FormData();
  form.append('chat_id', CHANNEL_ID);
  form.append('caption', `📁 ${filename}`);

  let endpoint;
  
  // Choose the right Telegram method based on category
  if (category === 'images') {
    // Try sending as photo for images < 10MB, otherwise as document
    if (buffer.length < 10 * 1024 * 1024) {
      form.append('photo', buffer, { filename, contentType: mimeType });
      endpoint = 'sendPhoto';
    } else {
      form.append('document', buffer, { filename, contentType: mimeType });
      endpoint = 'sendDocument';
    }
  } else if (category === 'videos') {
    form.append('video', buffer, { filename, contentType: mimeType });
    endpoint = 'sendVideo';
  } else if (category === 'audio') {
    form.append('audio', buffer, { filename, contentType: mimeType });
    endpoint = 'sendAudio';
  } else {
    form.append('document', buffer, { filename, contentType: mimeType });
    endpoint = 'sendDocument';
  }

  try {
    const response = await axios.post(`${BASE_URL}/${endpoint}`, form, {
      headers: form.getHeaders(),
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 120000 // 2 minute timeout for large files
    });

    const msg = response.data.result;
    const messageId = msg.message_id;

    let fileId = null;
    let thumbnailFileId = null;

    if (msg.document) {
      fileId = msg.document.file_id;
      thumbnailFileId = msg.document.thumbnail?.file_id || null;
    } else if (msg.photo) {
      // Photos come as array of sizes - get largest
      const photos = msg.photo;
      fileId = photos[photos.length - 1].file_id;
    } else if (msg.video) {
      fileId = msg.video.file_id;
      thumbnailFileId = msg.video.thumbnail?.file_id || null;
    } else if (msg.audio) {
      fileId = msg.audio.file_id;
    }

    return { fileId, messageId, thumbnailFileId };
  } catch (error) {
    // Fallback: send as document if specialized upload fails
    if (endpoint !== 'sendDocument') {
      const fallbackForm = new FormData();
      fallbackForm.append('chat_id', CHANNEL_ID);
      fallbackForm.append('caption', `📁 ${filename}`);
      fallbackForm.append('document', buffer, { filename, contentType: mimeType });
      
      const fallbackResponse = await axios.post(`${BASE_URL}/sendDocument`, fallbackForm, {
        headers: fallbackForm.getHeaders(),
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        timeout: 120000
      });

      const msg = fallbackResponse.data.result;
      return {
        fileId: msg.document.file_id,
        messageId: msg.message_id,
        thumbnailFileId: msg.document.thumbnail?.file_id || null
      };
    }
    throw error;
  }
}

/**
 * Get the download URL for a file from Telegram
 */
async function getTelegramFileUrl(fileId) {
  const response = await axios.get(`${BASE_URL}/getFile`, {
    params: { file_id: fileId }
  });
  
  const filePath = response.data.result.file_path;
  return `https://api.telegram.org/file/bot${BOT_TOKEN}/${filePath}`;
}

/**
 * Stream a file from Telegram to a response object
 */
async function streamFileFromTelegram(fileId, res, filename) {
  const fileUrl = await getTelegramFileUrl(fileId);
  
  const response = await fetch(fileUrl);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch file from Telegram: ${response.statusText}`);
  }

  // Set appropriate headers
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
  
  const contentType = response.headers.get('content-type');
  if (contentType) res.setHeader('Content-Type', contentType);
  
  const contentLength = response.headers.get('content-length');
  if (contentLength) res.setHeader('Content-Length', contentLength);

  // Stream the file
  response.body.pipe(res);
}

/**
 * Delete a message from Telegram channel
 */
async function deleteFromTelegram(messageId) {
  try {
    await axios.post(`${BASE_URL}/deleteMessage`, {
      chat_id: CHANNEL_ID,
      message_id: messageId
    });
    return true;
  } catch (error) {
    console.error('Failed to delete from Telegram:', error.message);
    return false;
  }
}

/**
 * Get thumbnail data URL for a file
 */
async function getThumbnailBuffer(thumbnailFileId) {
  try {
    const url = await getTelegramFileUrl(thumbnailFileId);
    const response = await fetch(url);
    const buffer = await response.buffer();
    return buffer;
  } catch (error) {
    return null;
  }
}

module.exports = {
  uploadToTelegram,
  getTelegramFileUrl,
  streamFileFromTelegram,
  deleteFromTelegram,
  getThumbnailBuffer
};
