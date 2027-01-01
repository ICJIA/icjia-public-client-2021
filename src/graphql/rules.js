import { gql } from "@/gql-client";

const GET_ALL_RULES_QUERY = gql`
  query allRules {
    rules(sort: "publishedAt:desc") {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      title
      slug
      summary
      citation
      citationURL
    }
  }
`;

const GET_SINGLE_RULE_QUERY = gql`
  query singleRules($slug: String!) {
    rules(filters: { slug: { eq: $slug } }) {
      id: documentId
      created_at: createdAt
      updated_at: updatedAt
      published_at: publishedAt
      title
      slug
      summary
      citation
      citationURL
    }
  }
`;

export { GET_ALL_RULES_QUERY, GET_SINGLE_RULE_QUERY };
