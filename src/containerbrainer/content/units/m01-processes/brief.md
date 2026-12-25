Let’s get Dispatch’s first version answering a request from your computer.
Use the commands in Understand as you work through these steps.

1. Prepare the lab; its terminal opens beside the lesson.
2. Start the supplied `app.py` using the command in Understand.
   Keep the assigned name, lab label, and local port mapping.
3. Request `/healthz` and read the application’s logs.
4. Stop the container, observe the failed request, then start the same container again.
5. Leave the API running and choose **Check work**.

You’re ready to check when your container is running and `/healthz` returns `"service": "dispatch"`.
In your notes, explain why the request failed while the container was stopped even though its image was still there.
This lesson gives you every command you need.
The module’s mission will ask for a similar result without listing the commands.
