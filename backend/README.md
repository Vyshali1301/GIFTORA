# GIFTORA Serverless Backend (AWS SAM)

This backend provides real multi-user authentication, persistent shared events across devices, private wishlists, server-side Secret Santa matching, individual reveal authorization, and atomic late-dropout reassignment.

## AWS Resources Defined in `template.yaml`

- **Amazon Cognito** (`GiftoraUserPool`, `GiftoraUserPoolClient`) — email/password registration, login, token refresh, password reset, SPA public client (no client secret).
- **Amazon DynamoDB** (`GiftoraTable`) — single-table design, `PAY_PER_REQUEST`, encryption at rest, Point-in-Time Recovery (PITR), `GSI1` for invite-code lookup and user memberships.
- **Amazon API Gateway HTTP API** (`GiftoraHttpApi`) — Cognito JWT authorizer enforcing caller identity on every protected route.
- **AWS Lambda** (`GiftoraApiFunction`) — Node.js 24 (`arm64`) business logic with table-scoped DynamoDB IAM policy (`DynamoDBCrudPolicy`).

## DynamoDB Key Schema

| Entity | PK | SK | Notes |
| :--- | :--- | :--- | :--- |
| Event | `EVENT#<eventId>` | `META` | `GSI1PK=INVITE#<code>`, optimistic `version` |
| Member | `EVENT#<eventId>` | `MEMBER#<userId>` | `GSI1PK=USER#<userId>`, `status=joined\|withdrawn` |
| Preferences | `EVENT#<eventId>` | `PREFS#<userId>` | Readable & writable only by `userId` |
| Wishlist | `EVENT#<eventId>` | `WISHLIST#<userId>` | Readable & writable only by `userId` |
| Exclusion | `EVENT#<eventId>` | `EXCLUSION#<ruleId>` | Organizer-managed |
| Assignment | `EVENT#<eventId>` | `ASSIGNMENT#<giverId>` | **Never** returned as a full map |
| Audit | `EVENT#<eventId>` | `AUDIT#<iso>#<id>` | Privacy-safe (zero mappings) |
| Idempotency | `EVENT#<eventId>` | `IDEMPOTENCY#<key>` | Prevents duplicate withdrawal execution |
| Notification | `EVENT#<eventId>` | `NOTIF#<userId>#<iso>` | Readable only by `userId` |

## Deploy Instructions

Prerequisites: AWS CLI + AWS SAM CLI + configured AWS credentials.

```bash
cd backend
sam build
sam deploy --guided
```

After deployment, set these environment variables in **AWS Amplify Hosting → App settings → Environment variables** and redeploy the frontend:

```env
VITE_AWS_REGION=<AwsRegion output>
VITE_COGNITO_USER_POOL_ID=<UserPoolId output>
VITE_COGNITO_CLIENT_ID=<UserPoolClientId output>
VITE_API_BASE_URL=<ApiBaseUrl output>
```
