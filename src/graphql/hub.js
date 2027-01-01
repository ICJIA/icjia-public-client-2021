/* eslint-disable graphql/template-strings */
/* Querying different GraphQL server -- no way for multiple schemas. */
/* See: https://github.com/apollographql/apollo-tooling/issues/1535 */

import { gql } from "@/gql-client";
const ignoredGqlTag = gql;

const GET_ARTICLE_COUNT_QUERY = ignoredGqlTag`
  query countFilterArticles {
    articlesConnection: articles_connection(filters: { itemStatus: { eq: "published" } }) {
      pageInfo {
        total
      }
    }
  }
`;

const GET_DATASET_COUNT_QUERY = ignoredGqlTag`
  query countDataset{
    datasetsConnection: datasets_connection(filters: { itemStatus: { eq: "published" } }) {
      pageInfo {
        total
      }
    }
  }
`;

const GET_ALL_DATASETS_QUERY = ignoredGqlTag`
  query datasets {
   datasets (sort: "date:desc",  filters: {itemStatus: { eq: "published" }}) {
      id: documentId
      title
      date
      slug
      description
      status: itemStatus
      external
      categories
      tags
      project
      updatedAt
    }
  }
`;

const GET_ALL_ARTICLES_QUERY = ignoredGqlTag`
  query articles {
    articles(filters: { itemStatus: { eq: "published" } }) {
      id: documentId
      title
      slug
      abstract
      authors
      date
      tags
      categories
    }
  }
`;

const GET_ARTICLE_GROUP_QUERY = ignoredGqlTag`
  query articleGroup ($articleLimit: Int!, $start: Int!) {
    articles(
      pagination: { limit: $articleLimit, start: $start }
      sort: "date:desc"
      filters: { itemStatus: { eq: "published" } }
    ) {
      id: documentId
      title
      slug
      abstract
      authors
      date
       tags
      categories
    }
  }
`;

const GET_ALL_APPS_QUERY = ignoredGqlTag`
  query apps {
    apps(sort: "date:desc", filters: { itemStatus: { eq: "published" } }) {
      id: documentId
      title
      slug
      date
      description
      date
      contributors
      image
      tags
      categories
      updatedAt
      
    }
  }
`;

export {
  GET_ALL_ARTICLES_QUERY,
  GET_ARTICLE_GROUP_QUERY,
  GET_ARTICLE_COUNT_QUERY,
  GET_DATASET_COUNT_QUERY,
  GET_ALL_DATASETS_QUERY,
  GET_ALL_APPS_QUERY,
};
