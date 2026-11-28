# EventHub on AWS ECS Fargate (AWS Academy)

> AWS Academy restricts IAM: use the existing **LabRole** (do not create roles). Always check
> which services your lab allows (ECR, ECS, EC2/ALB, CloudWatch). Sessions expire: redeploy if needed.

## 0. Database: MongoDB Atlas (free M0)
1. Create a free M0 cluster at https://www.mongodb.com/atlas, a DB user, and allow `0.0.0.0/0` in Network Access (course only).
2. Copy the connection string: `mongodb+srv://USER:PASS@cluster.mongodb.net/eventhub`.
   ECS tasks are disposable, so MongoDB must not run in a task without persistent storage.

## 1. Push images to ECR
```powershell
$REGION="us-east-1"; $ACCOUNT=(aws sts get-caller-identity --query Account --output text)
aws ecr create-repository --repository-name eventhub-backend  --region $REGION
aws ecr create-repository --repository-name eventhub-frontend --region $REGION
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com"
docker build -t eventhub-backend  ./backend
docker build -t eventhub-frontend ./frontend
docker tag eventhub-backend  "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/eventhub-backend:1.0"
docker tag eventhub-frontend "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/eventhub-frontend:1.0"
docker push "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/eventhub-backend:1.0"
docker push "$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/eventhub-frontend:1.0"
```

## 1b. Secrets (AWS Secrets Manager)
Keep secrets out of the task definition text:
```powershell
aws secretsmanager create-secret --name eventhub/mongo-uri      --secret-string "mongodb+srv://USER:PASS@cluster.mongodb.net/eventhub" --region $REGION
aws secretsmanager create-secret --name eventhub/jwt-secret     --secret-string "<64 random chars>" --region $REGION
aws secretsmanager create-secret --name eventhub/admin-password --secret-string "<strong password>" --region $REGION
```
`backend-task.json` reads them through the `secrets` block (`valueFrom` = full secret ARN: copy it from the create-secret output,
it ends with a random suffix). **If your Academy lab blocks Secrets Manager**, fall back to plain `environment` entries for
`MONGO_URI`, `JWT_SECRET`, `ADMIN_PASSWORD` and say so in your report (limitation of the lab).

## 2. Cluster and task definitions
1. ECS console > Clusters > Create `eventhub-cluster` (Fargate).
2. Edit `task-definitions/*.json`: replace `<ACCOUNT_ID>`, `<REGION>` and the secret ARNs.
3. Task definitions > Create new > **JSON** tab > paste each file.

## 3. Load balancer (one ALB, path routing)
- Target group `tg-frontend` (IP, HTTP **8080**, health check `/`) and `tg-backend` (IP, HTTP 5000, health check `/api/health`).
- ALB listener :80, default action -> `tg-frontend`; rule `/api/*` -> `tg-backend`.
- Security groups: ALB allows 80 from anywhere; tasks allow 8080 (frontend) / 5000 (backend) only from the ALB security group.

## 4. Services
- `eventhub-backend`: 2 tasks, attached to `tg-backend`. 
- `eventhub-frontend`: 2 tasks, attached to `tg-frontend`.
- Use public subnets + "auto-assign public IP" (needed to pull from ECR and reach Atlas without a NAT gateway).
- The ALB sends `/api/*` straight to the backend, so the frontend's Nginx `/api` proxy is never used on ECS.
  That is why `frontend-task.json` sets `BACKEND_HOST=127.0.0.1` (a harmless placeholder: Nginx only needs a resolvable name to start).
  Only if you want Nginx itself to proxy to the API would you need a real backend address (e.g. ECS Service Connect / internal ALB).
- The frontend image runs as a non-root user and listens on **8080** (unprivileged Nginx).

## 5. Test and scale
- Open `http://<ALB-DNS>`; check `http://<ALB-DNS>/api/health`.
- Update the backend service: desired tasks 2 -> 4 and show the targets turning healthy.
- Stop a task manually: ECS starts a replacement.

## 6. Cost and cleanup (do it after the demo)
Fargate tasks and the ALB are billed per hour. Delete: ECS services (desired 0, then delete), cluster, ALB,
target groups, ECR repositories, CloudWatch log groups, and the Atlas cluster if no longer needed.
