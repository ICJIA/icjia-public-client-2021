/* eslint-disable graphql/template-strings */
import { gql } from "@/gql-client";

const GET_ALL_UNITS_QUERY = gql`
  query allUnits {
    units {
      id: documentId
      title
      shortName
      url
      summary
      created_at: createdAt
      updated_at: updatedAt
      body
    }
  }
`;

const GET_SINGLE_UNIT_QUERY = gql`
  query unit($slug: String!) {
    units(filters: { slug: { eq: $slug } }) {
      id: documentId
      title
      shortName
      created_at: createdAt
      updated_at: updatedAt
      url
      summary
      slug
      body
    }
  }
`;

export { GET_ALL_UNITS_QUERY, GET_SINGLE_UNIT_QUERY };
