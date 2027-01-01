import { gql } from "@/gql-client";

const GET_ALL_REGULATIONS_QUERY = gql`
  query allRegulations {
    regulations(sort: "publishedAt:desc") {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      title
      slug
      summary
      url
    }
  }
`;

export { GET_ALL_REGULATIONS_QUERY };
