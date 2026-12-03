const nodemailer = require('nodemailer');


// =====================================================
// EMAIL TRANSPORTER
// =====================================================

const transporter = nodemailer.createTransport({

    service: 'gmail',

    auth: {

        user: process.env.EMAIL_USER,

        pass: process.env.EMAIL_PASSWORD

    }

});


// =====================================================
// SEND EMAIL
// =====================================================

exports.sendEmail = async (data) => {

    try {

        const mailOptions = {

            from: process.env.EMAIL_USER,

            to: data.recipient_email,

            subject:
                data.title ||
                'GoBill ERP Notification',

            text:
                data.message

        };


        const info =
            await transporter.sendMail(
                mailOptions
            );


        console.log(
            'Email sent successfully:',
            info.messageId
        );


        return {

            success: true,

            message:
                'Email sent successfully',

            messageId:
                info.messageId

        };

    } catch (error) {

        console.error(
            'Email service error:',
            error
        );


        return {

            success: false,

            error:
                error.message

        };

    }

};