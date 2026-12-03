const notificationModel =
  require("../models/notificationModel");

// ======================================================
// FILTERS
// ======================================================

const getFilterOptions = async (req, res) => {

  try {

    return res.json({
      success: true,
      data: notificationModel.getFilterOptionsModel()
    });

  } catch (error) {

    console.error("Notification filters error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// STATISTICS
// ======================================================

const getStatistics = async (req, res) => {

  try {

    const data =
      await notificationModel.getStatisticsModel();

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Notification statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// DASHBOARD
// ======================================================

const getNotifications = async (req, res) => {

  try {

    const {
      search,
      module,
      channel,
      read_status
    } = req.query;

    const data =
      await notificationModel.getNotifications({
        search,
        module,
        channel,
        read_status
      });

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// GET SINGLE
// ======================================================

const getNotificationById = async (req, res) => {

  try {

    const data =
      await notificationModel.getNotificationByIdModel(
        req.params.id
      );

    if (!data) {

      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });

    }

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Get notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// SEND
// ======================================================

const sendNotification = async (req, res) => {

  try {

    const {
      module,
      channel,
      type,
      recipient,
      title,
      message
    } = req.body;

    if (
      !module ||
      !channel ||
      !type ||
      !recipient ||
      !title ||
      !message
    ) {

      return res.status(400).json({
        success: false,
        message:
          "Module, channel, type, recipient, title and message are required"
      });

    }

    const data =
      await notificationModel.createNotificationModel({
        module,
        channel,
        type,
        recipient,
        title,
        message
      });

    return res.status(201).json({
      success: true,
      message: "Notification sent successfully",
      data
    });

  } catch (error) {

    console.error("Send notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// MARK ALL READ
// ======================================================

const markAllRead = async (req, res) => {

  try {

    const data =
      await notificationModel.markAllReadModel();

    return res.json({
      success: true,
      message: "All notifications marked as read",
      data
    });

  } catch (error) {

    console.error("Mark all read error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// MARK ONE READ
// ======================================================

const markRead = async (req, res) => {

  try {

    const data =
      await notificationModel.markReadModel(
        req.params.id
      );

    if (!data) {

      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });

    }

    return res.json({
      success: true,
      message: "Notification marked as read",
      data
    });

  } catch (error) {

    console.error("Mark read error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// DELETE
// ======================================================

const deleteNotification = async (req, res) => {

  try {

    const data =
      await notificationModel.deleteNotificationModel(
        req.params.id
      );

    if (!data) {

      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });

    }

    return res.json({
      success: true,
      message: "Notification deleted successfully"
    });

  } catch (error) {

    console.error("Delete notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// TEMPLATES
// ======================================================

const getTemplates = async (req, res) => {

  try {

    const data =
      await notificationModel.getTemplatesModel(
        req.query.search
      );

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Get templates error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

const createTemplate = async (req, res) => {

  try {

    const {
      name,
      module,
      channel,
      subject,
      body
    } = req.body;

    if (
      !name ||
      !module ||
      !channel ||
      !subject ||
      !body
    ) {

      return res.status(400).json({
        success: false,
        message:
          "Name, module, channel, subject and body are required"
      });

    }

    const data =
      await notificationModel.createTemplateModel({
        name,
        module,
        channel,
        subject,
        body
      });

    return res.status(201).json({
      success: true,
      message: "Template created successfully",
      data
    });

  } catch (error) {

    console.error("Create template error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

const updateTemplate = async (req, res) => {

  try {

    const data =
      await notificationModel.updateTemplateModel(
        req.params.id,
        req.body
      );

    if (!data) {

      return res.status(404).json({
        success: false,
        message: "Template not found"
      });

    }

    return res.json({
      success: true,
      message: "Template updated successfully",
      data
    });

  } catch (error) {

    console.error("Update template error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

const deleteTemplate = async (req, res) => {

  try {

    const data =
      await notificationModel.deleteTemplateModel(
        req.params.id
      );

    if (!data) {

      return res.status(404).json({
        success: false,
        message: "Template not found"
      });

    }

    return res.json({
      success: true,
      message: "Template deleted successfully"
    });

  } catch (error) {

    console.error("Delete template error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// ANNOUNCEMENTS
// ======================================================

const getAnnouncements = async (req, res) => {

  try {

    const data =
      await notificationModel.getAnnouncementsModel();

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Get announcements error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

const createAnnouncement = async (req, res) => {

  try {

    const {
      title,
      body,
      audience,
      status,
      publish_at,
      expire_at
    } = req.body;

    if (!title || !body || !audience || !status) {

      return res.status(400).json({
        success: false,
        message:
          "Title, body, audience and status are required"
      });

    }

    const data =
      await notificationModel.createAnnouncementModel({
        title,
        body,
        audience,
        status,
        publish_at,
        expire_at
      });

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully",
      data
    });

  } catch (error) {

    console.error("Create announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

const deleteAnnouncement = async (req, res) => {

  try {

    const data =
      await notificationModel.deleteAnnouncementModel(
        req.params.id
      );

    if (!data) {

      return res.status(404).json({
        success: false,
        message: "Announcement not found"
      });

    }

    return res.json({
      success: true,
      message: "Announcement deleted successfully"
    });

  } catch (error) {

    console.error("Delete announcement error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// SCHEDULES
// ======================================================

const getSchedules = async (req, res) => {

  try {

    const data =
      await notificationModel.getSchedulesModel();

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Get schedules error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

const createSchedule = async (req, res) => {

  try {

    const {
      name,
      template_id,
      channel,
      recipients,
      repeat,
      run_at,
      active
    } = req.body;

    if (
      !name ||
      !template_id ||
      !channel ||
      !recipients ||
      !repeat ||
      !run_at
    ) {

      return res.status(400).json({
        success: false,
        message:
          "Name, template, channel, recipients, repeat and run at are required"
      });

    }

    const data =
      await notificationModel.createScheduleModel({
        name,
        template_id,
        channel,
        recipients,
        repeat,
        run_at,
        active:
          active === undefined
            ? true
            : active
      });

    return res.status(201).json({
      success: true,
      message: "Schedule created successfully",
      data
    });

  } catch (error) {

    console.error("Create schedule error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================
// HISTORY
// ======================================================

const getHistory = async (req, res) => {

  try {

    const {
      search,
      module,
      channel,
      status,
      from,
      to
    } = req.query;

    const data =
      await notificationModel.getHistoryModel({
        search,
        module,
        channel,
        status,
        from,
        to
      });

    return res.json({
      success: true,
      data
    });

  } catch (error) {

    console.error("Get notification history error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });

  }
};

// ======================================================

module.exports = {

  getFilterOptions,
  getStatistics,
  getNotifications,
  getNotificationById,
  sendNotification,
  markAllRead,
  markRead,
  deleteNotification,

  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,

  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,

  getSchedules,
  createSchedule,

  getHistory
};