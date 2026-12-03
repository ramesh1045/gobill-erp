exports.sendSMS = async (data) => {

    try {

        console.log(
            'SMS NOTIFICATION'
        );

        console.log({

            phone:
                data.recipient_phone,

            message:
                data.message

        });

        return {

            success: true,

            message:
                'SMS notification sent successfully'

        };

    } catch (error) {

        console.error(
            'SMS service error:',
            error
        );

        return {

            success: false,

            error:
                error.message

        };

    }

};