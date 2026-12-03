exports.sendPushNotification = async (data) => {

    try {

        console.log(
            'PUSH NOTIFICATION'
        );

        console.log({

            title:
                data.title,

            message:
                data.message,

            recipient:
                data.recipient_name

        });

        return {

            success: true,

            message:
                'Push notification sent successfully'

        };

    } catch (error) {

        console.error(
            'Push notification error:',
            error
        );

        return {

            success: false,

            error:
                error.message

        };

    }

};